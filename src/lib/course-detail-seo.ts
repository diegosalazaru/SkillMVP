import sourceMetadata from "../../data/normalized/course-source-metadata.json";

import { ACADEMY_ID_PREFIX, ACADEMY_POLICY, ACADEMY_SOURCE_ID } from "./data-europa-academy-source";

type CourseSeoSource = {
  courseId: string;
  ingestion?: { sourceIdentity?: { sourceId: string } };
  machineDecision?: { policyId: string };
};

export const buildCourseDetailIndexability = (records: readonly CourseSeoSource[]) => {
  // Either scoped source marker keeps a listing out of search-engine admission.
  // A missing attribution or decision field must not relax this independent boundary.
  const excludedIds = new Set(
    records
      .filter(
        (record) =>
          record.ingestion?.sourceIdentity?.sourceId === "microsoft-learn-github" ||
          record.machineDecision?.policyId === "microsoft-learn-github-listing" ||
          record.ingestion?.sourceIdentity?.sourceId === ACADEMY_SOURCE_ID ||
          record.machineDecision?.policyId === ACADEMY_POLICY.policyId
      )
      .map((record) => record.courseId)
  );

  return (courseId: string) => !courseId.startsWith(ACADEMY_ID_PREFIX) && !excludedIds.has(courseId);
};

export const isCourseDetailIndexable = buildCourseDetailIndexability(sourceMetadata);
