import { lstatSync, readFileSync } from "node:fs";
import { z } from "zod";

import {
  ACADEMY_CHANGES, ACADEMY_COUNT, ACADEMY_EXPORT, ACADEMY_HANDBOOK, ACADEMY_ID_PREFIX,
  ACADEMY_LICENSE, ACADEMY_PLATFORM, ACADEMY_POLICY, ACADEMY_PROVIDER, ACADEMY_RIGHTS, ACADEMY_SCOPE,
  ACADEMY_SOURCE_ID, academyCourseUrl
} from "../../src/lib/data-europa-academy-source";
export { ACADEMY_COUNT, ACADEMY_EXPORT, ACADEMY_PLATFORM, ACADEMY_POLICY, ACADEMY_SOURCE_ID };

const hash = z.string().regex(/^[a-f0-9]{64}$/);
const Snapshot = z.object({
  version: z.literal("data-europa-academy/1"),
  observedOn: z.string().date(),
  exportRows: z.number().int().min(ACADEMY_COUNT).max(32),
  exportSha256: hash, csvSha256: hash, rightsSha256: hash, handbookSha256: hash,
  records: z.array(z.object({
    id: z.enum(["10702","10705","10706","10707"]),
    title: z.string().min(1).max(160), url: z.string().url(),
    level: z.enum(["beginner","intermediate","advanced"]),
    lessonCount: z.number().int().min(1).max(99), pageSha256: hash
  }).strict()).length(ACADEMY_COUNT)
}).strict();

export const parseAcademySnapshot = (input: unknown, asOf: string) => {
  const snapshot = Snapshot.parse(input);
  if (snapshot.observedOn !== asOf) throw new Error("Academy capture must be fresh UTC evidence.");
  if (new Set(snapshot.records.map((r) => r.id)).size !== ACADEMY_COUNT) {
    throw new Error("Academy snapshot must contain exactly the approved identities.");
  }
  for (const record of snapshot.records) {
    const [, title, count, level] = ACADEMY_SCOPE[record.id];
    if (record.level !== level) throw new Error("Academy first-party level differs from the reviewed scope.");
    if (record.url !== academyCourseUrl(record.id) || record.title !== title || record.lessonCount !== count) {
      throw new Error("Academy canonical URL, parent title or reviewed lesson count disagrees with scope.");
    }
  }
  return snapshot;
};

export const loadAcademySnapshot = (path: string, asOf: string) => {
  const stats = lstatSync(path);
  if (!stats.isFile() || stats.size > 16_384) throw new Error("Expected one bounded Academy snapshot file.");
  const bytes = readFileSync(path);
  if (bytes.length > 16_384) throw new Error("Academy snapshot exceeds file limit.");
  return parseAcademySnapshot(JSON.parse(bytes.toString("utf8")), asOf);
};

export const buildAcademyCandidates = (
  snapshot: z.infer<typeof Snapshot>,
  { asOf, receivedAt, batchId }: { asOf: string; receivedAt: string; batchId: string }
) => ({
  batchId, receivedAt,
  candidates: snapshot.records.map(({ id: nativeId, title, url, level, lessonCount, pageSha256 }) => {
    const id = ACADEMY_ID_PREFIX + nativeId;
    const free = { id: id + "-free", model: "free", amount: 0, currency: "USD",
      normalizedUsdAmount: 0, qualifier: "exact", cadence: "other", referenceMarket: null,
      scope: "Public Academy course materials", normalizationBasis: "provider_published_usd",
      actionUrl: url, evidenceUrls: [ACADEMY_HANDBOOK, url], observedAt: asOf,
      accessContext: "public_provider_page", conditions: "Free public learning materials. No credential is implied." };
    return {
      candidateId: ACADEMY_SOURCE_ID + ":" + nativeId, proposedCourseId: id,
      sourceIdentity: { sourceId: ACADEMY_SOURCE_ID, providerCourseId: nativeId },
      platform: ACADEMY_PLATFORM, provider: ACADEMY_PROVIDER, canonicalSourceUrl: url, observedAt: asOf, discoveredAt: asOf,
      course: {
        id, title, platform: ACADEMY_PLATFORM, url, level, skillSlug: "data-analysis",
        durationHours: null, language: "unknown", priceModel: "free", priceAmount: 0,
        currency: "USD", priceInterval: null, rating: null, reviewCount: null, certificate: null,
        lastUpdatedAt: null, shortDescription: null, syllabusBullets: [], prerequisitesBullets: [], source: "other"
      },
      fieldEvidence: [
        ...["title","platform","sourceUrl","level","availability","lessonCount"].map((field) => ({field, sourceUrl: url, observedAt: asOf})),
        {field: "pricingOptions", sourceUrl: ACADEMY_HANDBOOK, observedAt: asOf}
      ],
      pricingEvidence: [free],
      availability: {status: "current", evidenceUrls: [url, ACADEMY_EXPORT], observedAt: asOf},
      sourceMetadata: {
        courseId: id, sourceUrl: url, sourceType: ACADEMY_POLICY.allowedSourceType,
        verificationStatus: "partially_verified", publicationStatus: "published", lastVerifiedAt: asOf,
        verifiedFields: {title:true, platform:true, sourceUrl:true, level:true, availability:true,
          price:true, pricingOptions:true, duration:false, certificate:false, language:false},
        sourceCategory: "data-analysis", sourceRecordDigest: pageSha256,
        lessonCount, exportEvidence: { url: ACADEMY_EXPORT, csvSha256: snapshot.csvSha256,
          zipSha256: snapshot.exportSha256, rightsSha256: snapshot.rightsSha256, handbookSha256: snapshot.handbookSha256 },
        attribution: {creator: ACADEMY_PROVIDER, sourceUrl: url, rightsUrl: ACADEMY_RIGHTS, license: "CC BY 4.0",
          licenseUrl: ACADEMY_LICENSE, changes: ACADEMY_CHANGES},
        notes: "Isolated listing-only pilot. No instructional prose, third-party material, assets or endorsement."
      }
    };
  })
});
