import { z } from "zod";
import { AcceptedSourceMetadataSchema } from "./schema/candidate";
import type { Course } from "./schema/course";

export const SAYLOR_PLATFORM = "Saylor University";
const platform = SAYLOR_PLATFORM;
const sourceId = "saylor-university-manual";
export const SAYLOR_ID_PREFIX = "saylor-university-";
const courseHost = "learn.saylor.org";
const termsUrl = "https://www.saylor.org/TermsOfUse";
const licenseUrl = "https://creativecommons.org/licenses/by/3.0/";
const changes = "Selected and normalized first-party listing facts only; no source media, third-party content, or final exams reproduced.";

const completionPriceCondition = "Free for full course access and the final exam for a completion certificate; an account and confirmed enrollment are required for full access.";
const completionAccess = "Create an account and enroll for full access. Earn the free non-credit course certificate by scoring at least 70% on the final exam.";
const completionWithContinuingEducation = (units: number) =>
  `${completionAccess} The certificate lists ${units} continuing education units (CEUs); these do not establish college credit or professional certification.`;

const scopes = {
  "saylor-university-bus250": {
    nativeId: "BUS250", title: "Introduction to Business Intelligence and Analytics", skill: "data-analysis", level: "unknown",
    courseUrl: "https://learn.saylor.org/course/bus250?section=0",
    durationHours: 46,
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=82114",
    priceCondition: "Full access requires an account and enrollment. Training and the supervised final for a non-credit completion certificate are free; the optional ACE recommended credit exam is separate.",
    continuingEducationUnits: 4.6,
    access: "Create an account and enroll for full access. Earn the free non-credit course certificate by scoring at least 70% on the online-proctored final exam. It lists 4.6 continuing education units (CEUs); these do not establish college credit or professional certification. The optional college-credit pathway is separate."
  },
  "saylor-university-bus402": {
    nativeId: "BUS402", title: "Project Management", skill: "project-management", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=84751",
    priceCondition: "Free for full course access and the non-credit certificate exam; enrollment and online proctoring required. The optional college-credit path is not represented.",
    access: "Create an account and enroll for full access. Earn the free non-credit course certificate by scoring at least 70% on the online-proctored final exam. The optional college-credit pathway is separate."
  },
  "saylor-university-cs105": {
    nativeId: "CS105", title: "Introduction to Python", skill: "python", level: "beginner",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=94217",
    priceCondition: "Free for full course access and the final exam for a completion certificate; an account and confirmed enrollment are required for full access.",
    access: "Create an account and enroll for full access. Earn the free non-credit course certificate by scoring at least 70% on the final exam."
  },
  "saylor-university-cs205": {
    nativeId: "CS205", title: "Building with Artificial Intelligence", skill: "ai", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=70297",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 4.8,
    access: completionWithContinuingEducation(4.8)
  },
  "saylor-university-cs250": {
    nativeId: "CS250", title: "Python for Data Science", skill: "data-science", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=37867",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 6.7,
    access: completionWithContinuingEducation(6.7)
  },
  "saylor-university-cs403": {
    nativeId: "CS403", title: "Introduction to Modern Database Systems", skill: "data-analysis", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=81486",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 2.9,
    access: completionWithContinuingEducation(2.9)
  },
  "saylor-university-prdv006": {
    nativeId: "PRDV006", title: "Spreadsheets II: Formatting and Functions", skill: "data-analysis", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=82823",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 1.1,
    access: completionWithContinuingEducation(1.1)
  },
  "saylor-university-prdv251": {
    nativeId: "PRDV251", title: "Introduction to HTML and CSS", skill: "frontend", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=82160",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 1.5,
    access: completionWithContinuingEducation(1.5)
  },
  "saylor-university-prdv401": {
    nativeId: "PRDV401", title: "Introduction to JavaScript I", skill: "frontend", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=36837",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 1.7,
    access: completionWithContinuingEducation(1.7)
  },
  "saylor-university-prdv402": {
    nativeId: "PRDV402", title: "Introduction to JavaScript II", skill: "frontend", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=67715",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 1.2,
    access: completionWithContinuingEducation(1.2)
  },
  "saylor-university-prdv004": {
    nativeId: "PRDV004", title: "Spreadsheets", skill: "data-analysis", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=90764",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 0.5,
    access: completionWithContinuingEducation(0.5)
  },
  "saylor-university-prdv007": {
    nativeId: "PRDV007", title: "Spreadsheets III: Presenting Data", skill: "data-analysis", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=82842",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 1,
    access: completionWithContinuingEducation(1)
  },
  "saylor-university-prdv200": {
    nativeId: "PRDV200", title: "Communicating with Data", skill: "data-analysis", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=82088",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 0.9,
    access: completionWithContinuingEducation(0.9)
  },
  "saylor-university-cs207": {
    nativeId: "CS207", title: "Fundamentals of Machine Learning", skill: "machine-learning", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=91181",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 1.9,
    access: completionWithContinuingEducation(1.9)
  },
  "saylor-university-cs260": {
    nativeId: "CS260", title: "Introduction to Cryptography and Network Security", skill: "cybersecurity", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=73818",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 5,
    requireDirectEvidence: true,
    access: completionWithContinuingEducation(5)
  },
  "saylor-university-cs406": {
    nativeId: "CS406", title: "Information Security", skill: "cybersecurity", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=29506",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 4.6,
    requireDirectEvidence: true,
    access: completionWithContinuingEducation(4.6)
  },
  "saylor-university-prdv420": {
    nativeId: "PRDV420", title: "Introduction to R Programming", skill: "data-analysis", level: "unknown",
    courseUrl: "https://learn.saylor.org/course/prdv420?section=0",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=56581",
    priceCondition: completionPriceCondition,
    continuingEducationUnits: 1.3,
    requireDirectEvidence: true,
    access: completionWithContinuingEducation(1.3)
  },
  "saylor-university-bus204": {
    nativeId: "BUS204", title: "Business Statistics", skill: "data-analysis", level: "unknown",
    syllabus: "https://learn.saylor.org/mod/page/view.php?id=88774",
    priceCondition: "Full access requires an account and enrollment. Training and the online-proctored final for a non-credit completion certificate are free; the optional ACE recommended credit exam is separate and may incur proctoring charges.",
    continuingEducationUnits: 4,
    requireDirectEvidence: true,
    access: "Create an account and enroll for full access. Earn the free non-credit course certificate by scoring at least 70% on the online-proctored final exam. It lists 4 continuing education units (CEUs); these do not establish college credit or professional certification. The optional college-credit pathway is separate and may have proctoring charges."
  }
} as const;

export type SaylorListing = {
  creator: string;
  sourceUrl: string;
  syllabusUrl: string;
  noticesUrl: string;
  license: string;
  licenseUrl: string;
  changes: string;
  access: string;
};

const Credit = z.object({
  creator: z.literal(platform), sourceUrl: z.string().url(), syllabusUrl: z.string().url(),
  termsUrl: z.literal(termsUrl), license: z.literal("CC BY 3.0 Unported"),
  licenseUrl: z.literal(licenseUrl), changes: z.literal(changes)
});

type Marker = {
  courseId: string;
  sourceUrl?: string;
  listingEvidence?: unknown;
  ingestionCandidateId?: string;
  ingestion?: { sourceIdentity?: { sourceId: string; providerCourseId?: string | null }; platform?: string; provider?: string };
  attribution?: { creator?: string; sourceUrl?: string };
};
type CourseOrigin = Pick<Course, "id" | "platform" | "url">;

const identifiedPlatform = (value: string | undefined) =>
  ["saylor university", "saylor academy"].includes(value?.trim().toLowerCase() ?? "");

const isSaylorProviderUrl = (value: string | undefined) => {
  try {
    const host = new URL(value ?? "").hostname.toLowerCase();
    return host === "saylor.org" || host.endsWith(".saylor.org");
  } catch {
    return false;
  }
};

export const hasSaylorId = (id: string) => id.toLowerCase().startsWith(SAYLOR_ID_PREFIX);

export const isSaylorCourseOrigin = ({ id, platform, url }: CourseOrigin) =>
  hasSaylorId(id) || identifiedPlatform(platform) || isSaylorProviderUrl(url);

export const hasSaylorMetadata = (record: Marker) =>
  hasSaylorId(record.courseId) || isSaylorProviderUrl(record.sourceUrl) ||
  record.ingestionCandidateId?.startsWith(sourceId + ":") === true ||
  record.ingestion?.sourceIdentity?.sourceId === sourceId ||
  identifiedPlatform(record.ingestion?.platform) || identifiedPlatform(record.ingestion?.provider) ||
  identifiedPlatform(record.attribution?.creator) || isSaylorProviderUrl(record.attribution?.sourceUrl);

const matchesCourseUrl = (value: string | undefined, canonical: string) => {
  try {
    const candidate = new URL(value ?? "");
    const expected = new URL(canonical);
    return candidate.hostname === expected.hostname &&
      candidate.pathname.toLowerCase().replace(/\/+$/, "") === expected.pathname;
  } catch {
    return false;
  }
};

// undefined is unrelated; false is a Saylor origin that must not reach public surfaces.
export const resolveSaylorListing = (
  course: Course,
  catalog: readonly CourseOrigin[],
  metadata: readonly Marker[]
): SaylorListing | false | undefined => {
  const matchById = metadata.filter((record) => record.courseId === course.id);
  if (!isSaylorCourseOrigin(course) && !matchById.some(hasSaylorMetadata)) return undefined;
  if (!Object.hasOwn(scopes, course.id) || matchById.length !== 1) return false;

  const scope = scopes[course.id as keyof typeof scopes];
  const canonical = "courseUrl" in scope
    ? scope.courseUrl
    : `https://${courseHost}/course/${scope.nativeId.toLowerCase()}`;
  const expectedDuration = "durationHours" in scope ? scope.durationHours : null;
  if (
    catalog.filter((record) => record.id === course.id || matchesCourseUrl(record.url, canonical)).length !== 1 ||
    metadata.filter((record) =>
      record.courseId === course.id || matchesCourseUrl(record.sourceUrl, canonical) ||
      matchesCourseUrl(record.attribution?.sourceUrl, canonical) ||
      record.ingestionCandidateId === sourceId + ":" + scope.nativeId ||
      (record.ingestion?.sourceIdentity?.sourceId === sourceId &&
        record.ingestion.sourceIdentity.providerCourseId === scope.nativeId)
    ).length !== 1
  ) return false;

  const parsed = AcceptedSourceMetadataSchema.safeParse(matchById[0]);
  if (!parsed.success) return false;
  const { data } = parsed;
  const { ingestion, lastVerifiedAt } = data;
  const credit = Credit.safeParse(data.attribution);
  const [price] = data.pricingEvidence ?? [];
  if (
    course.platform !== platform || course.url !== canonical || course.title !== scope.title ||
    course.skillSlug !== scope.skill || course.level !== scope.level || course.source !== "manual" ||
    course.priceModel !== "free" || course.priceAmount !== 0 || course.currency !== "USD" ||
    course.priceInterval !== null || course.certificate !== true || course.language !== "unknown" ||
    course.durationHours !== expectedDuration || course.rating !== null || course.reviewCount !== null ||
    course.pricingOptions.length !== 0 || course.offeringType !== null || course.workload !== null ||
    course.credential !== null || course.costModel !== null || course.lastUpdatedAt !== null ||
    course.shortDescription !== null || course.syllabusBullets.length !== 0 ||
    course.prerequisitesBullets.length !== 0 || course.toolsTechnologies.length !== 0 ||
    course.practicalWorkBullets.length !== 0 ||
    data.sourceUrl !== canonical || data.sourceType !== "official_provider_page" ||
    data.publicationStatus !== "published" || data.verificationStatus !== "partially_verified" ||
    !["title", "platform", "sourceUrl", "availability", "price", "pricingOptions", "certificate"].every(
      (field) => data.verifiedFields[field] === true) ||
    data.verifiedFields.level !== (scope.level !== "unknown") ||
    data.verifiedFields.duration !== (expectedDuration !== null) ||
    !["language", "rating", "reviewCount"].every((field) => data.verifiedFields[field] === false) ||
    data.ingestionCandidateId !== sourceId + ":" + scope.nativeId ||
    !data.humanReview || data.machineDecision || !lastVerifiedAt || data.humanReview.reviewedAt < lastVerifiedAt ||
    ingestion?.platform !== platform || ingestion.provider !== platform || ingestion.observedAt !== lastVerifiedAt ||
    ingestion.sourceIdentity?.sourceId !== sourceId || ingestion.sourceIdentity.providerCourseId !== scope.nativeId ||
    ingestion.availability.status !== "current" || ingestion.availability.observedAt !== lastVerifiedAt ||
    ![canonical, scope.syllabus].every((url) => ingestion.availability.evidenceUrls.includes(url)) ||
    ![["title", canonical], ["platform", canonical], ["sourceUrl", canonical], ["availability", canonical],
      ["pricingOptions", scope.syllabus], ["certificate", scope.syllabus]].every(([field, sourceUrl]) =>
      data.fieldEvidence?.some((fact) => fact.field === field && fact.sourceUrl === sourceUrl &&
        fact.observedAt === lastVerifiedAt)) ||
    !credit.success || credit.data.sourceUrl !== canonical || credit.data.syllabusUrl !== scope.syllabus ||
    data.pricingEvidence?.length !== 1 || !price || price.model !== "free" || price.actionUrl !== canonical ||
    price.observedAt !== lastVerifiedAt || price.id !== course.id + "-free" ||
    price.scope !== "Self-paced training and non-credit course certificate path" ||
    price.accessContext !== "public_provider_page" || price.referenceMarket !== null ||
    price.conditions !== scope.priceCondition || ![scope.syllabus, canonical].every((url) => price.evidenceUrls.includes(url))
  ) return false;

  if ("requireDirectEvidence" in scope) {
    const evidence = z.object({
      observedOn: z.literal(lastVerifiedAt),
      course: z.object({url:z.literal(canonical),httpStatus:z.literal(200),sha256:z.string().regex(/^[a-f0-9]{64}$/)}),
      syllabus: z.object({url:z.literal(scope.syllabus),httpStatus:z.literal(200),sha256:z.string().regex(/^[a-f0-9]{64}$/)})
    }).safeParse(data.listingEvidence);
    if (!evidence.success) return false;
  }

  if (expectedDuration !== null && !data.fieldEvidence?.some((fact) =>
    fact.field === "duration" && fact.sourceUrl === scope.syllabus &&
    fact.observedAt === lastVerifiedAt)) return false;

  if ("continuingEducationUnits" in scope) {
    const completion = z.object({
      continuingEducationUnits: z.literal(scope.continuingEducationUnits),
      sourceUrl: z.literal(scope.syllabus)
    }).safeParse(data.completionCertificate);
    if (!completion.success || !data.fieldEvidence?.some((fact) =>
      fact.field === "continuingEducationUnits" && fact.sourceUrl === scope.syllabus &&
      fact.observedAt === lastVerifiedAt)) return false;
  }

  return { ...credit.data, noticesUrl: credit.data.termsUrl, access: scope.access };
};
