import { createHash } from "node:crypto";
import { z } from "zod";

import { getMicrosoftLearnAttribution } from "../../src/lib/microsoft-learn-attribution";
import { AcceptedSourceMetadataSchema } from "../../src/lib/schema/candidate";
import { CourseSchema } from "../../src/lib/schema/course";
import {
  fetchMicrosoftLearnPaths,
  isMicrosoftPathSlug,
  microsoftBatchForSlug,
  microsoftBatchPaths,
  microsoftCanonicalCourseUrl,
  microsoftExpectedUid,
  microsoftCourseId,
  type MicrosoftBatch,
  MICROSOFT_AVAILABLE_PILOT_PATHS,
  MICROSOFT_REQUEST_TIMEOUT_MS,
  MICROSOFT_SOURCE_ID,
  type MicrosoftPathObservation,
  type MicrosoftPathSlug,
  readMicrosoftSourceDocument
} from "./microsoft-learn-source";

const BRANCH_URL = "https://api.github.com/repos/MicrosoftDocs/learn/git/ref/heads/main";
const RAW = "https://raw.githubusercontent.com/MicrosoftDocs/learn/";
const DOCUMENTS = {
  LICENSE: "e056e7c3ec54533985dfb3a4c6ef70dab8ca2e42",
  ThirdPartyNotices: "25ca6dcd63ab578ea8d686741dfbb9637211e366"
};
const FullCommitSchema = z.string().regex(/^[a-f0-9]{40}$/);
const DocumentDigestSchema = z.string().regex(/^[a-f0-9]{64}$/);
export const MICROSOFT_REFRESH_RECEIPT_VERSION = "microsoft-accepted-refresh/2";
const DAY_MS = 24 * 60 * 60 * 1000;

type ComparedRecord = {
  courseId: string;
  uid: string;
  slug: MicrosoftPathSlug;
  url: string;
  title: string;
  level: string;
};
type ObservationStatus = "unchanged" | "changed" | "unverified" | "retirement_pending" | "withdrawal_verified";

const RetirementProofSchema = z.object({
  retiredOn: z.string().date(),
  repositoryDigest: DocumentDigestSchema,
  canonicalStatus: z.union([z.literal(404),z.literal(410)])
});
const PriorReceiptSchema = z.object({
  version: z.literal(MICROSOFT_REFRESH_RECEIPT_VERSION),
  sourceId: z.literal(MICROSOFT_SOURCE_ID),
  observationStartedAt: z.string().datetime(),
  observedAt: z.string().datetime(),
  observedOn: z.string().date(),
  revision: FullCommitSchema,
  records: z.array(z.object({
    courseId: z.string(),
    uid: z.string(),
    url: z.string(),
    status: z.enum(["unchanged", "changed", "unverified", "retirement_pending", "withdrawal_verified"]),
    retirementProof: RetirementProofSchema.optional()
  })).max(MICROSOFT_AVAILABLE_PILOT_PATHS)
});

export const selectAcceptedMicrosoftRecords = (
  rawCatalog: unknown,
  rawMetadata: unknown,
  batch: MicrosoftBatch = "canary"
): ComparedRecord[] => {
  const sources = AcceptedSourceMetadataSchema.array().parse(rawMetadata);
  const catalog = CourseSchema.array().parse(rawCatalog);
  const accepted = sources.filter((row) =>
    row.ingestion?.sourceIdentity?.sourceId === MICROSOFT_SOURCE_ID &&
    row.publicationStatus === "published"
  );
  const records = accepted.map((row) => {
    const matches = catalog.filter((c) => c.id === row.courseId);
    if (matches.length !== 1) throw new Error("Expected one catalog row for Microsoft source metadata.");
    const [course] = matches;
    const slug = /^https:\/\/learn\.microsoft\.com\/en-us\/training\/paths\/([^/]+)\/$/.exec(course.url)?.[1];
    const uid = row.ingestion!.sourceIdentity!.providerCourseId;
    if (course.id !== microsoftCourseId(uid) || !slug || !isMicrosoftPathSlug(slug) || course.url !== microsoftCanonicalCourseUrl(slug) ||
        (microsoftExpectedUid(slug) && microsoftExpectedUid(slug) !== uid) ||
        !getMicrosoftLearnAttribution({ id: course.id, platform: course.platform, externalUrl: course.url }, row)) {
      throw new Error("Accepted Microsoft record lacks matching reviewed provenance.");
    }
    return {
      courseId: course.id, uid, slug,
      url: course.url, title: course.title, level: course.level
    };
  });
  for (const key of ["courseId", "uid", "slug"] as const) {
    if (new Set(records.map((record) => record[key])).size !== records.length) {
      throw new Error("Duplicate accepted Microsoft " + key + ".");
    }
  }
  const scoped = records.filter((row) => microsoftBatchForSlug(row.slug) === batch);
  if (!scoped.length || scoped.length > MICROSOFT_AVAILABLE_PILOT_PATHS) {
    throw new Error("Missing or out-of-bound accepted Microsoft Learn snapshot.");
  }
  if (batch !== "canary") {
    const expected = microsoftBatchPaths(batch);
    const published = new Set(scoped.map((row) => row.slug));
    if (published.size !== expected.length || expected.some((slug) => !published.has(slug))) {
      throw new Error("Microsoft " + batch + " refresh requires the exact published snapshot.");
    }
  }
  return scoped.sort((a,b) => a.courseId.localeCompare(b.courseId));
};

const checkedRead = async (url: string, fetchImpl: typeof fetch) => {
  const res = await fetchImpl(url, {
    redirect: "manual", signal: AbortSignal.timeout(MICROSOFT_REQUEST_TIMEOUT_MS)
  });
  if (res.status !== 200 || (res.url && res.url !== url)) {
    await res.body?.cancel();
    throw new Error("Could not verify Microsoft source revision or license documents.");
  }
  return readMicrosoftSourceDocument(res);
};
const gitBlobHash = (body: string) => {
  const bytes = Buffer.from(body, "utf8");
  return createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
};

export const resolveLicensedMicrosoftRevision = async (fetchImpl: typeof fetch = fetch) => {
  const response = z.object({
    ref: z.literal("refs/heads/main"),
    object: z.object({ type: z.literal("commit"), sha: FullCommitSchema })
  }).parse(JSON.parse(await checkedRead(BRANCH_URL, fetchImpl)));
  const revision = response.object.sha;
  for (const [name, digest] of Object.entries(DOCUMENTS)) {
    const body = await checkedRead(RAW + revision + "/" + name, fetchImpl);
    if (gitBlobHash(body) !== digest) {
      throw new Error("Microsoft source notices changed; refresh paused pending exact-use review.");
    }
  }
  return revision;
};

export const classifyMicrosoftRefresh = ({
  accepted, observations, revision, now, observationStart = now, previous
}: {
  accepted: ComparedRecord[];
  observations: MicrosoftPathObservation[];
  revision: string;
  now: Date;
  observationStart?: Date;
  previous?: unknown;
}) => {
  FullCommitSchema.parse(revision);
  const observationStartedAt = observationStart.toISOString();
  const observedAt = now.toISOString();
  const observedOn = observedAt.slice(0, 10);
  if (observationStartedAt.slice(0, 10) !== observedOn || observationStart > now) {
    throw new Error("Microsoft refresh crossed a UTC date boundary or clock reversed; no receipt emitted.");
  }
  const yesterday = new Date(Date.parse(observedOn) - DAY_MS).toISOString().slice(0, 10);
  const prior = previous === undefined ? undefined : PriorReceiptSchema.parse(previous);
  if (prior && (prior.observedOn !== prior.observationStartedAt.slice(0, 10) ||
      prior.observedOn !== prior.observedAt.slice(0, 10) ||
      Date.parse(prior.observationStartedAt) > Date.parse(prior.observedAt) ||
      Date.parse(prior.observedAt) > now.getTime() ||
      new Set(prior.records.map((r) => r.courseId)).size !== prior.records.length)) {
    throw new Error("Ambiguous previous Microsoft refresh receipt.");
  }
  if (prior && (prior.records.length !== accepted.length || accepted.some((a) =>
    !prior.records.some((r) => r.courseId === a.courseId && r.uid === a.uid && r.url === a.url)
  ))) throw new Error("Previous Microsoft refresh receipt is for a different accepted set.");
  if (new Set(observations.map((observation) => observation.slug)).size !== observations.length) {
    throw new Error("Duplicate live observations.");
  }
  const bySlug = new Map(observations.map((o) => [o.slug, o]));
  const records = accepted.map((row) => {
    const o = bySlug.get(row.slug);
    let status: ObservationStatus = "unverified";
    let reason: string = o?.reason ?? "missing_observation";
    let retirementProof: z.infer<typeof RetirementProofSchema> | undefined;
    let changes: { field: "title" | "level"; previous: string; observed: string }[] = [];
    if (o?.parsed && o.directAvailable && o.canonicalStatus === 200) {
      if (o.parsed.uid !== row.uid) {
        reason = "provider_identity_mismatch";
      } else {
        changes = (["title", "level"] as const).flatMap((field) =>
          o.parsed![field] === row[field] ? [] : [{ field, previous: row[field], observed: o.parsed![field] }]
        );
        status = changes.length ? "changed" : "unchanged";
        reason = changes.length ? "same_uid_with_changed_facts" : "same_uid_and_facts";
      }
    } else if (o?.retired?.uid === row.uid && o.retired.day <= observedOn &&
        (o.canonicalStatus === 404 || o.canonicalStatus === 410) &&
        o.sourceRecordDigest && DocumentDigestSchema.safeParse(o.sourceRecordDigest).success) {
      retirementProof = {
        retiredOn: o.retired.day, repositoryDigest: o.sourceRecordDigest, canonicalStatus: o.canonicalStatus
      };
      const older = prior?.records.find((r) => r.courseId === row.courseId && r.uid === row.uid && r.url === row.url);
      const priorCorroborates = prior?.observedOn === yesterday && older?.retirementProof &&
        (older.status === "retirement_pending" || older.status === "withdrawal_verified") &&
        older.retirementProof.retiredOn === retirementProof.retiredOn;
      status = priorCorroborates ? "withdrawal_verified" : "retirement_pending";
      reason = priorCorroborates ? "explicit_retirement_and_two_utc_days_of_unavailability" : "requires_second_utc_day";
    }
    return {
      courseId: row.courseId, uid: row.uid, url: row.url, status, reason, changes,
      repositoryDigest: o?.sourceRecordDigest ?? null,
      canonicalStatus: o?.canonicalStatus ?? null,
      ...(retirementProof ? { retirementProof } : {})
    };
  });
  return {
    version: MICROSOFT_REFRESH_RECEIPT_VERSION,
    sourceId: MICROSOFT_SOURCE_ID,
    revision, observationStartedAt, observedAt, observedOn, records,
    readyForCanaryReview: records.length > 0 && records.every((r) => r.status === "unchanged"),
    productionWrites: false
  };
};

export const refreshAcceptedMicrosoftRecords = async ({
  rawCatalog, rawMetadata, previous, batch = "canary", fetchImpl = fetch, clock = () => new Date()
}: {
  rawCatalog: unknown;
  rawMetadata: unknown;
  previous?: unknown;
  batch?: MicrosoftBatch;
  fetchImpl?: typeof fetch;
  clock?: () => Date;
}) => {
  const observationStart = clock();
  const accepted = selectAcceptedMicrosoftRecords(rawCatalog, rawMetadata, batch);
  const revision = await resolveLicensedMicrosoftRevision(fetchImpl);
  const fetched = await fetchMicrosoftLearnPaths({
    limit: MICROSOFT_AVAILABLE_PILOT_PATHS, revision,
    acceptedSlugs: accepted.map((row) => row.slug), batch, fetchImpl
  });
  return {
    ...classifyMicrosoftRefresh({
      accepted, observations: fetched.response.results, revision, observationStart,
      now: clock(), previous
    }),
    requestsUsed: fetched.attempts + 3
  };
};
