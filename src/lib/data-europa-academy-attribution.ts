import { z } from "zod";

import {
  ACADEMY_CHANGES, ACADEMY_EXPORT, ACADEMY_ID_PREFIX, ACADEMY_LICENSE, ACADEMY_PLATFORM,
  ACADEMY_POLICY, ACADEMY_PROVIDER, ACADEMY_RIGHTS, ACADEMY_SCOPE, ACADEMY_SOURCE_ID,
  academyCourseUrl, hasAcademyOriginMetadata, isAcademyCourseOrigin
} from "./data-europa-academy-source";
import { AcceptedSourceMetadataSchema } from "./schema/candidate";

const digest = z.string().regex(/^[a-f0-9]{64}$/);
const Evidence = z.object({
  url: z.literal(ACADEMY_EXPORT), csvSha256: digest, zipSha256: digest,
  rightsSha256: digest, handbookSha256: digest
});
const Credit = z.object({
  creator: z.literal(ACADEMY_PROVIDER), sourceUrl: z.string().url(),
  license: z.literal("CC BY 4.0"), licenseUrl: z.literal(ACADEMY_LICENSE),
  rightsUrl: z.literal(ACADEMY_RIGHTS), changes: z.literal(ACADEMY_CHANGES)
});

export const getAcademyAttribution = (
  course: { id: string; platform: string; externalUrl: string; title: string; level: string },
  input: unknown
) => {
  const metadata = AcceptedSourceMetadataSchema.safeParse(input);
  if (!metadata.success || course.platform !== ACADEMY_PLATFORM ||
      !course.id.startsWith(ACADEMY_ID_PREFIX)) return null;
  const { data } = metadata;
  const identity = data.ingestion?.sourceIdentity;
  const nativeId = identity?.providerCourseId;
  if (!nativeId || !Object.hasOwn(ACADEMY_SCOPE, nativeId) ||
      course.id !== ACADEMY_ID_PREFIX + nativeId) return null;
  const scopeId = nativeId as keyof typeof ACADEMY_SCOPE;
  const [, title, count, level] = ACADEMY_SCOPE[scopeId];
  const canonical = academyCourseUrl(scopeId);
  if (
    data.courseId !== course.id || data.sourceUrl !== canonical || course.externalUrl !== canonical ||
    course.title !== title || course.level.toLowerCase() !== level || data.lessonCount !== count ||
    data.sourceType !== ACADEMY_POLICY.allowedSourceType || data.publicationStatus !== "published" ||
    data.verificationStatus === "pending" || identity.sourceId !== ACADEMY_SOURCE_ID ||
    !["title", "platform", "sourceUrl", "level", "availability"].every((field) => data.verifiedFields[field] === true) ||
    data.ingestion?.platform !== ACADEMY_PLATFORM || data.ingestion.provider !== ACADEMY_PROVIDER ||
    data.ingestion.availability.status !== "current" ||
    ![canonical, ACADEMY_EXPORT].every((url) => data.ingestion?.availability.evidenceUrls.includes(url)) ||
    data.machineDecision?.policyId !== ACADEMY_POLICY.policyId ||
    data.machineDecision.policyVersion !== ACADEMY_POLICY.policyVersion ||
    data.machineDecision.actor !== ACADEMY_POLICY.actor || data.machineDecision.outcome !== "publish" ||
    !digest.safeParse(data.sourceRecordDigest).success ||
    !Evidence.safeParse(data.exportEvidence).success ||
    !data.fieldEvidence?.some((fact) => fact.field === "title" && fact.sourceUrl === canonical)
  ) return null;
  const credit = Credit.safeParse(data.attribution);
  if (!credit.success || credit.data.sourceUrl !== canonical) return null;
  return { ...credit.data, creator: "European Union · Publications Office", noticesUrl: credit.data.rightsUrl };
};

type CourseCreditInput = Parameters<typeof getAcademyAttribution>[0];
type AcademyMetadataInput = Parameters<typeof hasAcademyOriginMetadata>[0];

export const canExposeAcademyOrigin = (course: CourseCreditInput, metadata: readonly AcademyMetadataInput[]) => {
  const hasAcademyOrigin = isAcademyCourseOrigin(course) || metadata.some(hasAcademyOriginMetadata);
  return !hasAcademyOrigin || (metadata.length === 1 && getAcademyAttribution(course, metadata[0]) !== null);
};
