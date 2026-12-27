import normalizedCatalog from "../../data/normalized/courses.json";
import sourceMetadata from "../../data/normalized/course-source-metadata.json";

import { hasSaylorId, hasSaylorMetadata, isSaylorCourseOrigin } from "./saylor-listing";
import { hasDrChuckId, hasDrChuckMetadata, isDrChuckCourseOrigin } from "./dr-chuck-listing";
import { ACADEMY_ID_PREFIX, hasAcademyOriginMetadata, isAcademyCourseOrigin } from "./data-europa-academy-source";

type CourseSeoSource = Parameters<typeof hasSaylorMetadata>[0] & {
  courseId: string;
  sourceUrl?: string;
  ingestion?: { sourceIdentity?: { sourceId: string } };
  machineDecision?: { policyId: string };
};

export const buildCourseDetailIndexability = (
  records: readonly CourseSeoSource[],
  catalog: readonly {id: string; platform: string; url: string}[] = []
) => {
  // Either scoped source marker keeps a listing out of search-engine admission.
  // A missing attribution or decision field must not relax this independent boundary.
  const excludedIds = new Set(
    records
      .filter(
        (record) =>
          record.ingestion?.sourceIdentity?.sourceId === "microsoft-learn-github" ||
          record.machineDecision?.policyId === "microsoft-learn-github-listing" ||
          hasAcademyOriginMetadata(record) || hasSaylorMetadata(record) || hasDrChuckMetadata(record)
      )
      .map((record) => record.courseId)
  );

  for (const course of catalog) {
    if (isAcademyCourseOrigin({id: course.id, platform: course.platform, externalUrl: course.url}) ||
        isSaylorCourseOrigin(course) || isDrChuckCourseOrigin(course)) {
      excludedIds.add(course.id);
    }
  }

  return (courseId: string) => !courseId.startsWith(ACADEMY_ID_PREFIX) && !hasSaylorId(courseId) && !hasDrChuckId(courseId) && !excludedIds.has(courseId);
};

export const isCourseDetailIndexable = buildCourseDetailIndexability(sourceMetadata, normalizedCatalog);
