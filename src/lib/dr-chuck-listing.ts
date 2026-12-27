import { z } from "zod";
import { AcceptedSourceMetadataSchema } from "./schema/candidate";
import type { Course } from "./schema/course";

export const DR_CHUCK_PLATFORM = "Dr. Chuck";
export const PY4E_ID = "dr-chuck-py4e";
const ID_PREFIX = "dr-chuck-";
const SOURCE_ID = "dr-chuck-manual";
const NATIVE_ID = "PY4E";
const URL = "https://www.py4e.com/";
const SYLLABUS = "https://www.py4e.com/lessons";
const CREATOR = "Charles R. Severance";
const LICENSE = "CC BY 4.0";
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
const CHANGES = "Selected and normalized first-party listing facts only; no source media, third-party content or assessments reproduced.";
const PRICE_SCOPE = "Free self-paced course access";
const CONDITIONS = "Self-paced course access is free. Sign in for the gradebook, autograded assignments and badges; external certificate offerings are separate and their costs are not asserted.";
export const PY4E_PRICE_LABEL = "Free course access";

const Credit = z.object({
  creator: z.literal(CREATOR), sourceUrl: z.literal(URL), syllabusUrl: z.literal(SYLLABUS),
  rightsUrl: z.literal(URL), license: z.literal(LICENSE), licenseUrl: z.literal(LICENSE_URL),
  changes: z.literal(CHANGES)
});
const Digest = z.string().regex(/^[a-f0-9]{64}$/);
// Require the original persisted free-price fields explicitly, even though the
// shared pricing parser supplies a backward-compatible default qualifier.
const ExactFreePrice = z.array(z.object({
  model:z.literal("free"), amount:z.literal(0), normalizedUsdAmount:z.literal(0),
  currency:z.literal("USD"), qualifier:z.literal("exact"), cadence:z.literal("other"),
  normalizationBasis:z.literal("provider_published_usd")
})).length(1);
const ListingEvidence = z.object({
  observedOn: z.string().date(),
  course: z.object({url:z.literal(URL), httpStatus:z.literal(200), sha256:Digest}),
  syllabus: z.object({url:z.literal(SYLLABUS), httpStatus:z.literal(200), sha256:Digest})
});
export type DrChuckListing = z.infer<typeof Credit> & { access: string };

type Marker = {
  courseId: string; sourceUrl?: string; ingestionCandidateId?: string; pricingEvidence?: unknown;
  ingestion?: {sourceIdentity?: {sourceId:string;providerCourseId?:string|null};platform?:string;provider?:string};
  attribution?: {creator?:string;sourceUrl?:string};
};
type Origin = Pick<Course, "id" | "platform" | "url">;
const isProviderName = (value?: string) =>
  ["dr. chuck", "dr chuck", "charles r. severance", "charles severance", "python for everybody"].includes(value?.trim().toLowerCase() ?? "");
const isOfficialHost = (value?: string) => {
  try {
    const host = new globalThis.URL(value ?? "").hostname.toLowerCase();
    return ["py4e.com", "pg4e.com", "dj4e.com", "wa4e.com"].some((domain) => host === domain || host.endsWith("." + domain));
  } catch { return false; }
};
export const hasDrChuckId = (id: string) => id.toLowerCase().startsWith(ID_PREFIX);
export const isDrChuckCourseOrigin = ({id, platform, url}:Origin) =>
  hasDrChuckId(id) || isProviderName(platform) || isOfficialHost(url);
export const hasDrChuckMetadata = (record:Marker) =>
  hasDrChuckId(record.courseId) || isOfficialHost(record.sourceUrl) ||
  record.ingestionCandidateId?.startsWith(SOURCE_ID + ":") === true ||
  record.ingestion?.sourceIdentity?.sourceId === SOURCE_ID ||
  isProviderName(record.ingestion?.platform) || isProviderName(record.ingestion?.provider) ||
  isProviderName(record.attribution?.creator) || isOfficialHost(record.attribution?.sourceUrl);

// All PY4E aliases refer to the same scoped course, never additional listings.
const isPythonAlias = (value?: string) => {
  try {
    const host = new globalThis.URL(value ?? "").hostname.toLowerCase();
    return host === "py4e.com" || host.endsWith(".py4e.com");
  } catch { return false; }
};

// undefined = unrelated; false = scoped provider origin that must not reach public surfaces.
export const resolveDrChuckListing = (course:Course, catalog:readonly Origin[], metadata:readonly Marker[]):DrChuckListing|false|undefined => {
  const matchById = metadata.filter((record) => record.courseId === course.id);
  if (!isDrChuckCourseOrigin(course) && !matchById.some(hasDrChuckMetadata)) return undefined;
  if (course.id !== PY4E_ID || matchById.length !== 1) return false;
  if (catalog.filter((record) => record.id === course.id || isPythonAlias(record.url)).length !== 1 ||
      metadata.filter((record) => record.courseId === course.id || isPythonAlias(record.sourceUrl) ||
        isPythonAlias(record.attribution?.sourceUrl) || record.ingestionCandidateId === SOURCE_ID + ":" + NATIVE_ID ||
        (record.ingestion?.sourceIdentity?.sourceId === SOURCE_ID && record.ingestion.sourceIdentity.providerCourseId === NATIVE_ID)).length !== 1) return false;
  if (!ExactFreePrice.safeParse(matchById[0].pricingEvidence).success) return false;
  const parsed = AcceptedSourceMetadataSchema.safeParse(matchById[0]);
  if (!parsed.success) return false;
  const {data} = parsed;
  const {ingestion, lastVerifiedAt} = data;
  const credit = Credit.safeParse(data.attribution);
  const listingEvidence = ListingEvidence.safeParse(data.listingEvidence);
  const [price] = data.pricingEvidence ?? [];
  if (course.platform !== DR_CHUCK_PLATFORM || course.title !== "Python for Everybody" || course.url !== URL ||
      course.skillSlug !== "python" || course.level !== "beginner" || course.source !== "manual" ||
      course.priceModel !== "free" || course.priceAmount !== 0 || course.currency !== "USD" || course.priceInterval !== null ||
      course.certificate !== null || course.durationHours !== null || course.language !== "unknown" ||
      course.rating !== null || course.reviewCount !== null || course.lastUpdatedAt !== null || course.shortDescription !== null ||
      course.pricingOptions.length !== 0 || course.offeringType !== null || course.workload !== null ||
      course.credential !== null || course.costModel !== null || course.syllabusBullets.length !== 0 ||
      course.prerequisitesBullets.length !== 0 || course.toolsTechnologies.length !== 0 || course.practicalWorkBullets.length !== 0 ||
      data.sourceUrl !== URL || data.sourceType !== "official_provider_page" || data.publicationStatus !== "published" ||
      data.verificationStatus !== "partially_verified" || !lastVerifiedAt || !data.humanReview ||
      data.humanReview.reviewedAt < lastVerifiedAt || data.machineDecision || data.ingestionCandidateId !== SOURCE_ID + ":" + NATIVE_ID ||
      !["title","platform","sourceUrl","availability","price","pricingOptions","level"].every((key)=>data.verifiedFields[key] === true) ||
      !["certificate","duration","language","rating","reviewCount"].every((key)=>data.verifiedFields[key] === false) ||
      Object.entries(data.verifiedFields).some(([key,value])=>value && !["title","platform","sourceUrl","availability","price","pricingOptions","level"].includes(key)) ||
      ingestion?.platform !== DR_CHUCK_PLATFORM || ingestion.provider !== CREATOR || ingestion.observedAt !== lastVerifiedAt ||
      ingestion.sourceIdentity?.sourceId !== SOURCE_ID || ingestion.sourceIdentity.providerCourseId !== NATIVE_ID ||
      ingestion.availability.status !== "current" || ingestion.availability.observedAt !== lastVerifiedAt ||
      ![URL,SYLLABUS].every((url)=>ingestion.availability.evidenceUrls.includes(url)) ||
      ![["title",URL],["platform",URL],["sourceUrl",URL],["availability",URL],["pricingOptions",URL],["level",SYLLABUS]].every(([field,sourceUrl])=>
        data.fieldEvidence?.some((fact)=>fact.field===field && fact.sourceUrl===sourceUrl && fact.observedAt===lastVerifiedAt)) ||
      !credit.success || !listingEvidence.success || listingEvidence.data.observedOn !== lastVerifiedAt ||
      data.pricingEvidence?.length !== 1 || !price || price.id !== PY4E_ID + "-free" || price.model !== "free" ||
      price.actionUrl !== URL || price.observedAt !== lastVerifiedAt || price.scope !== PRICE_SCOPE ||
      price.accessContext !== "public_provider_page" || price.referenceMarket !== null || price.conditions !== CONDITIONS ||
      ![URL,SYLLABUS].every((url)=>price.evidenceUrls.includes(url))) return false;
  return {...credit.data,access:CONDITIONS};
};
