import sourceMetadata from "../../data/normalized/course-source-metadata.json";

type CourseSeoSource = {
  courseId: string;
  ingestion?: { sourceIdentity?: { sourceId: string } };
  machineDecision?: { policyId: string };
};

export const buildCourseDetailIndexability = (records: readonly CourseSeoSource[]) => {
  // Either repository-origin marker keeps a listing out of search-engine admission.
  // A missing attribution or decision field must not relax this independent boundary.
  const excludedIds = new Set(
    records
      .filter(
        (record) =>
          record.ingestion?.sourceIdentity?.sourceId === "microsoft-learn-github" ||
          record.machineDecision?.policyId === "microsoft-learn-github-listing"
      )
      .map((record) => record.courseId)
  );

  return (courseId: string) => !excludedIds.has(courseId);
};

export const isCourseDetailIndexable = buildCourseDetailIndexability(sourceMetadata);
