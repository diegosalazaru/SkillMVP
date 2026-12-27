import normalizedCatalog from "../../data/normalized/courses.json";
import sourceMetadata from "../../data/normalized/course-source-metadata.json";
import { courses as fallbackCourses } from "@/data/courses";
import { CourseSchema, type Course as NormalizedCourse } from "@/lib/schema/course";
import { formatPricingOption } from "@/lib/decision-support";
import { canExposeAcademyOrigin } from "./data-europa-academy-attribution";
import { ACADEMY_PLATFORM } from "./data-europa-academy-source";
import { hasSaylorMetadata, isSaylorCourseOrigin, resolveSaylorListing, SAYLOR_PLATFORM } from "./saylor-listing";
import { DR_CHUCK_PLATFORM, PY4E_PRICE_LABEL, resolveDrChuckListing } from "./dr-chuck-listing";
import { resolveMicrosoftTrainingAccess } from "./microsoft-training-access";
import type { Course } from "@/types/course";

const mapPlatform = (platform: string): Course["platform"] | null => {
  const normalized = platform.trim().toLowerCase();

  if (normalized === "coursera") {
    return "Coursera";
  }
  if (normalized === "udemy") {
    return "Udemy";
  }
  if (normalized === "edx") {
    return "edX";
  }
  if (normalized === ACADEMY_PLATFORM) return ACADEMY_PLATFORM;
  if (platform === SAYLOR_PLATFORM) return SAYLOR_PLATFORM;
  if (platform === DR_CHUCK_PLATFORM) return DR_CHUCK_PLATFORM;
  if (normalized === "pluralsight") {
    return "Pluralsight";
  }
  if (
    normalized === "linkedin learning" ||
    normalized === "linkedin-learning" ||
    normalized === "linkedin_learning"
  ) {
    return "LinkedIn Learning";
  }
  if (
    normalized === "microsoft learn" ||
    normalized === "microsoft-learn" ||
    normalized === "microsoft_learn"
  ) {
    return "Microsoft Learn";
  }

  return null;
};

const mapLevel = (level: NormalizedCourse["level"]): Course["level"] => {
  if (level === "advanced") {
    return "Advanced";
  }
  if (level === "intermediate") {
    return "Intermediate";
  }
  if (level === "beginner") {
    return "Beginner";
  }
  if (level === "mixed") {
    return "Mixed";
  }
  return "Unknown";
};

type SourceMetadata = {
  courseId: string;
  publicationStatus?: "published" | "source_blocked";
  verifiedFields: NonNullable<Course["verifiedFields"]>;
};

const sourceMetadataByCourseId = new Map(
  (sourceMetadata as SourceMetadata[]).map((metadata) => [metadata.courseId, metadata])
);
const sourceRowsByCourseId = new Map<string, Array<(typeof sourceMetadata)[number]>>();
for (const record of sourceMetadata) {
  const prior = sourceRowsByCourseId.get(record.courseId);
  if (prior) prior.push(record);
  else sourceRowsByCourseId.set(record.courseId, [record]);
}

const formatDurationText = (
  durationHours: number | null,
  workload: NormalizedCourse["workload"]
): string => {
  if (workload) {
    return workload.text;
  }

  if (durationHours == null) {
    return "Duration pending verification";
  }

  return `${durationHours} hours`;
};

export const formatPriceText = (course: NormalizedCourse): string => {
  const primaryPricingOption = course.pricingOptions[0];

  if (primaryPricingOption) {
    const model = {
      one_time: "One-time",
      subscription: "Program subscription",
      platform_subscription: "Platform subscription",
      free_audit: null,
      free: null
    }[primaryPricingOption.model];
    const formattedOption = formatPricingOption(primaryPricingOption);

    return model ? `${model}: ${formattedOption}` : formattedOption;
  }

  if (course.priceModel === "free") {
    return course.certificate ? "Free (paid certificate)" : "Free";
  }

  if (course.priceModel === "subscription") {
    return "Subscription — price unverified";
  }

  if (course.priceModel === "paid_once") {
    return course.certificate ? "Paid (certificate included)" : "Paid";
  }

  return "Price not verified";
};

const mapCourse = (course: NormalizedCourse): Course | null => {
  const platform = mapPlatform(course.platform);

  if (!platform) {
    return null;
  }

  const matches = sourceRowsByCourseId.get(course.id) ?? [];
  if (!canExposeAcademyOrigin({
    id: course.id, platform, externalUrl: course.url, title: course.title, level: course.level
  }, matches)) return null;

  const saylorListing = isSaylorCourseOrigin(course) || matches.some(hasSaylorMetadata)
    ? resolveSaylorListing(course, normalizedCatalog, sourceMetadata) : undefined;
  if (saylorListing === false) return null;
  const drChuckListing = resolveDrChuckListing(course, normalizedCatalog, sourceMetadata);
  if (drChuckListing === false) return null;
  const microsoftTrainingAccess = resolveMicrosoftTrainingAccess(course, matches);

  return {
    id: course.id,
    title: course.title,
    platform,
    skillTags: [course.skillSlug],
    level: mapLevel(course.level),
    priceModel: course.priceModel,
    priceAmount: course.priceAmount,
    currency: course.currency,
    priceInterval: course.priceInterval,
    priceText: saylorListing ? "Free course and non-credit certificate" : drChuckListing ? PY4E_PRICE_LABEL :
      microsoftTrainingAccess?.label ?? (course.platform === "Microsoft Learn" && course.priceModel === "free" &&
        course.pricingOptions.length === 0 ? "Price not verified" : formatPriceText(course)),
    durationHours: course.durationHours,
    durationText: formatDurationText(course.durationHours, course.workload),
    rating: course.rating,
    reviewCount: course.reviewCount,
    language: course.language,
    certificate: course.certificate,
    shortDescription: course.shortDescription,
    syllabusBullets: course.syllabusBullets,
    prerequisitesBullets: course.prerequisitesBullets,
    offeringType: course.offeringType,
    workload: course.workload,
    toolsTechnologies: course.toolsTechnologies,
    practicalWorkBullets: course.practicalWorkBullets,
    credential: course.credential,
    costModel: course.costModel,
    pricingOptions: course.pricingOptions,
    externalUrl: course.url,
    ...(saylorListing ? { saylorListing } : {}),
    ...(drChuckListing ? { drChuckListing } : {}),
    ...(microsoftTrainingAccess ? { microsoftTrainingAccess } : {}),
    verifiedFields: sourceMetadataByCourseId.get(course.id)?.verifiedFields ?? {}
  };
};

const parsedCatalog = CourseSchema.array().safeParse(normalizedCatalog);

const normalizedCourses = parsedCatalog.success
  ? parsedCatalog.data
      .filter(
        (course) =>
          sourceMetadataByCourseId.get(course.id)?.publicationStatus !== "source_blocked"
      )
      .map(mapCourse)
      .filter((course): course is Course => course !== null)
  : [];

export const courses: Course[] =
  normalizedCourses.length > 0 ? normalizedCourses : fallbackCourses;

const publishedCourseIdSet = new Set(courses.map((course) => course.id));

export const isPublishedCourseId = (courseId: string) =>
  publishedCourseIdSet.has(courseId);
