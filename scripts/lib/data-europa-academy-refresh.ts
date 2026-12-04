import { z } from "zod";

import { getAcademyAttribution } from "../../src/lib/data-europa-academy-attribution";
import {
  ACADEMY_COUNT, ACADEMY_ID_PREFIX, ACADEMY_SCOPE, ACADEMY_SOURCE_ID,
  academyCourseUrl, hasAcademyOriginMetadata, isAcademyCourseOrigin
} from "../../src/lib/data-europa-academy-source";
import { AcceptedSourceMetadataSchema } from "../../src/lib/schema/candidate";
import { CourseSchema } from "../../src/lib/schema/course";

const RELEASE_GENERATION = "data-europa-academy-export-2026-12-04T03-05-03-705Z-fe039389-4b40-4b4f-b9a7-df10a618972c";
const MAX_CAPTURE_MS = 90_000;
const MAX_AGE_MS = 15 * 60_000;
const SHA = z.string().regex(/^[a-f0-9]{64}$/);
const Time = z.string().datetime({precision:3});
const Capture = z.object({
  version: z.literal("data-europa-academy-refresh-evidence/1"),
  startedAt: Time, completedAt: Time,
  snapshot: z.object({
    version: z.literal("data-europa-academy/1"),
    observedOn: z.string().date(),
    exportRows: z.number().int().min(ACADEMY_COUNT).max(32),
    exportSha256: SHA, csvSha256: SHA, rightsSha256: SHA, handbookSha256: SHA,
    records: z.array(z.object({
      id: z.enum(["10702","10705","10706","10707"]),
      title: z.string().min(1).max(160).refine((value) => !/[\x00-\x1f]/.test(value)),
      url: z.string().url(),
      level: z.enum(["beginner","intermediate","advanced"]),
      lessonCount: z.number().int().min(1).max(99), pageSha256: SHA
    }).strict()).max(ACADEMY_COUNT)
  }).strict()
}).strict();

const selectReleasedRecords = (rawCatalog: unknown, rawMetadata: unknown) => {
  const catalog = CourseSchema.array().parse(rawCatalog);
  const metadata = AcceptedSourceMetadataSchema.array().parse(rawMetadata);
  const courseRows = catalog.filter((row) =>
    isAcademyCourseOrigin({id: row.id, platform: row.platform, externalUrl: row.url}));
  const sourceRows = metadata.filter((row) =>
    row.courseId.startsWith(ACADEMY_ID_PREFIX) || hasAcademyOriginMetadata(row));
  if (courseRows.length !== ACADEMY_COUNT || sourceRows.length !== ACADEMY_COUNT) {
    throw new Error("Academy refresh requires the exact published release cohort.");
  }
  return (Object.keys(ACADEMY_SCOPE) as (keyof typeof ACADEMY_SCOPE)[]).map((nativeId) => {
    const id = ACADEMY_ID_PREFIX + nativeId;
    const courses = courseRows.filter((item) => item.id === id);
    const sources = sourceRows.filter((item) => item.courseId === id);
    if (courses.length !== 1 || sources.length !== 1) throw new Error("Duplicate or missing released Academy identity.");
    const [course] = courses;
    const [source] = sources;
    if (source.ingestion?.batchId !== RELEASE_GENERATION ||
        !getAcademyAttribution({...course, externalUrl:course.url}, source)) {
      throw new Error("Academy release generation or verified provenance does not match.");
    }
    const digests = z.object({rightsSha256:SHA, handbookSha256:SHA}).parse(source.exportEvidence);
    return {nativeId, id, url:course.url, title:course.title, level:course.level,
      lessonCount:ACADEMY_SCOPE[nativeId][2], ...digests};
  });
};

export const reportAcademyRefresh = ({
  catalog, metadata, evidence, now = new Date()
}: {
  catalog: unknown;
  metadata: unknown;
  evidence?: unknown;
  now?: Date;
}) => {
  const accepted = selectReleasedRecords(catalog, metadata);
  const reportedAt = now.toISOString();
  const common = {version:"data-europa-academy-refresh-report/1", sourceId:ACADEMY_SOURCE_ID,
    releaseGeneration:RELEASE_GENERATION, reportedAt, productionWrites:false, withdrawalInferred:false};
  if (evidence === undefined) {
    return {...common, status:"indeterminate", readyForReview:false, reason:"no_complete_source_capture",
      records:accepted.map(({id,nativeId,url}) => ({id,nativeId,url,status:"indeterminate",changes:[]}))};
  }
  const capture = Capture.parse(evidence);
  const { snapshot,startedAt,completedAt } = capture;
  const start = Date.parse(startedAt);
  const end = Date.parse(completedAt);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start || end - start > MAX_CAPTURE_MS ||
      now.getTime() < end || now.getTime() - end > MAX_AGE_MS ||
      startedAt.slice(0,10) !== snapshot.observedOn || completedAt.slice(0,10) !== snapshot.observedOn ||
      reportedAt.slice(0,10) !== snapshot.observedOn) {
    throw new Error("Academy refresh evidence is stale, future-dated, reversed or outside the UTC capture window.");
  }
  const observations = new Map(snapshot.records.map((record) => [record.id, record]));
  if (observations.size !== snapshot.records.length ||
      snapshot.records.some((record) => record.url !== academyCourseUrl(record.id))) {
    throw new Error("Contradictory Academy source identity, duplicate ID or canonical URL.");
  }
  const noticesChanged = accepted.some((row) =>
    row.rightsSha256 !== snapshot.rightsSha256 || row.handbookSha256 !== snapshot.handbookSha256);
  const records = accepted.map((row) => {
    const fact = observations.get(row.nativeId);
    const changes = fact ? (["title","level","lessonCount"] as const).flatMap((field) =>
      fact[field] === row[field] ? [] : [{field,previous:row[field],observed:fact[field]}]) : [];
    return {id:row.id,nativeId:row.nativeId,url:row.url,
      status:!fact || noticesChanged ? "indeterminate" : changes.length ? "changed" : "unchanged", changes};
  });
  const status = records.some((row) => row.status === "indeterminate") ? "indeterminate"
    : records.some((row) => row.status === "changed") ? "changed" : "unchanged";
  return {...common, startedAt, completedAt, status, readyForReview:status === "unchanged",
    reason:noticesChanged ? "source_rights_or_free_access_evidence_changed"
      : observations.size !== ACADEMY_COUNT ? "incomplete_capture" : "complete_capture",
    exportSha256:snapshot.exportSha256, csvSha256:snapshot.csvSha256, records};
};
