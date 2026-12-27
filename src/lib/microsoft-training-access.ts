import { AcceptedSourceMetadataSchema } from "./schema/candidate";
import type { Course as NormalizedCourse } from "./schema/course";
import type { Course } from "../types/course";

const SOURCE_ID = "microsoft-learn-github";
const REVISION = "78abb8f2a6376c3d3448acb24722bf3800a77420";
const FAQ = "https://learn.microsoft.com/en-us/training/support/faq";
export const MICROSOFT_TRAINING_LABEL = "Free Microsoft Learn self-paced training";
const NOTE = "Self-paced training is free. Certification exams and separately billed services are excluded.";
const SCOPE = "Microsoft Learn self-paced training only";
const CONDITIONS = "Free self-paced training. This does not include certification exams or separately billed services.";

export type MicrosoftTrainingAccess = {
  courseId: string;
  sourceUrl: string;
  label: typeof MICROSOFT_TRAINING_LABEL;
  note: typeof NOTE;
};

// The normalized record is listing-only; the exact published source policy and
// evidence attest free training, not a new actionable offer or credential.
export const resolveMicrosoftTrainingAccess = (
  course: NormalizedCourse, matchingMetadata: unknown[]
): MicrosoftTrainingAccess | null => {
  const match = /^https:\/\/learn\.microsoft\.com\/en-us\/training\/paths\/([a-z0-9-]+)\/$/.exec(course.url);
  if (!match || course.platform !== "Microsoft Learn" || !/^microsoft-learn-[a-f0-9]{24}$/.test(course.id) ||
      course.priceModel !== "free" || course.priceAmount !== 0 || course.currency !== "USD" ||
      course.priceInterval != null || course.certificate != null || course.credential != null ||
      course.pricingOptions.length !== 0 || matchingMetadata.length !== 1) return null;
  const parsed = AcceptedSourceMetadataSchema.safeParse(matchingMetadata[0]);
  if (!parsed.success) return null;
  const data = parsed.data;
  const slug = match[1];
  const evidenceUrl = `https://github.com/MicrosoftDocs/learn/blob/${REVISION}/learn-pr/paths/${slug}/index.yml`;
  const source = data.ingestion;
  const decision = data.machineDecision;
  if (data.courseId !== course.id || data.sourceUrl !== course.url ||
      data.sourceType !== "official_provider_repository" || data.publicationStatus !== "published" ||
      data.verificationStatus === "pending" || data.sourceRevision !== REVISION ||
      typeof data.sourceRecordDigest !== "string" || !/^[a-f0-9]{64}$/.test(data.sourceRecordDigest) ||
      data.ingestionCandidateId !== `${SOURCE_ID}:${slug}` ||
      !["title", "platform", "sourceUrl", "availability", "price", "pricingOptions", "level"].every(field => data.verifiedFields[field] === true) ||
      !source || source.platform !== "Microsoft Learn" || source.provider !== "Microsoft" ||
      source.sourceIdentity?.sourceId !== SOURCE_ID || !source.sourceIdentity.providerCourseId ||
      source.availability.status !== "current" || !source.availability.evidenceUrls.includes(course.url) ||
      !source.availability.evidenceUrls.includes(evidenceUrl) ||
      decision?.actor !== "skillmvp:source-ready-policy" || decision.policyId !== "microsoft-learn-github-listing" ||
      decision.policyVersion !== "1.0.0" || decision.outcome !== "publish" ||
      !decision.reasons.includes("actionable_pricing_confirmed") || data.pricingEvidence?.length !== 1) return null;
  const price = data.pricingEvidence[0];
  if (price.id !== course.id + "-free-training" || price.model !== "free" || price.amount !== 0 ||
      price.currency !== "USD" || price.normalizedUsdAmount !== 0 || price.qualifier !== "exact" ||
      price.cadence !== "other" || price.scope !== SCOPE || price.normalizationBasis !== "provider_published_usd" ||
      price.actionUrl !== course.url || price.evidenceUrls.length !== 2 ||
      !price.evidenceUrls.includes(FAQ) || !price.evidenceUrls.includes(course.url) ||
      price.observedAt !== "2026-12-03" || price.referenceMarket !== null ||
      price.accessContext !== "public_provider_page" || price.conditions !== CONDITIONS) return null;
  return { courseId: course.id, sourceUrl: course.url, label: MICROSOFT_TRAINING_LABEL, note: NOTE };
};

export const getMicrosoftTrainingAccess = (course: Course): MicrosoftTrainingAccess | null => {
  const access = course.microsoftTrainingAccess;
  return access && course.platform === "Microsoft Learn" && access.courseId === course.id &&
    access.sourceUrl === course.externalUrl && access.label === MICROSOFT_TRAINING_LABEL && access.note === NOTE &&
    course.verifiedFields?.price === true && course.verifiedFields?.pricingOptions === true &&
    course.priceModel === "free" && course.priceAmount === 0 && course.currency === "USD" &&
    course.priceInterval == null && course.certificate == null && course.credential == null &&
    (course.pricingOptions?.length ?? 0) === 0 ? access : null;
};
