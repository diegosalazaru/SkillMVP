import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  MICROSOFT_SOURCE_ID,
  MICROSOFT_REVISION,
  microsoftBatchPaths,
  microsoftCanonicalCourseUrl,
  microsoftExpectedUid,
} from "./lib/microsoft-learn-source";

const batch = "batch-6";
const expected = new Map(
  microsoftBatchPaths(batch).map((slug) => [
    microsoftCanonicalCourseUrl(slug),
    microsoftExpectedUid(slug),
  ])
);
assert.equal(expected.size, 20);
assert.equal(new Set(expected.values()).size, expected.size);
assert(![...expected.values()].includes(undefined));
const workspace = process.argv[2]!;
assert.match(workspace, /^data\/staging\/cloud-review\.[A-Za-z0-9]{8}$/);
const readJson = (relativePath: string) => JSON.parse(readFileSync(relativePath, "utf8"));
const report = readJson(join(workspace, "exports", "report.json"));
assert.equal(report.sourceId, MICROSOFT_SOURCE_ID);
assert.equal(report.sourceRevision, MICROSOFT_REVISION);
assert.equal(report.microsoftBatch, batch);
assert.equal(report.sourcePaused, false);
assert.equal(report.discovered, expected.size);
assert.equal(report.valid, expected.size);
assert.equal(report.quarantined, 0);
assert.equal(report.confirmedWithdrawals, 0);
assert.equal(report.productionTargetsChanged, false);
assert.equal(report.isolatedUpdated, 0);

type Course = { id: string; url: string; platform: string };
type Evidence = {
  courseId: string;
  sourceUrl: string;
  publicationStatus: string;
  ingestion?: { sourceIdentity?: { sourceId: string; providerCourseId: string } };
};
const courses: Course[] = readJson("data/normalized/courses.json");
const evidence: Evidence[] = readJson("data/normalized/course-source-metadata.json");
const assertExactCohort = (records: Course[], rows: Evidence[]) => {
  assert.equal(records.length, expected.size);
  assert.equal(rows.length, expected.size);
  const links = new Set<string>();
  const rowIds = new Set(rows.map((row) => row.courseId));
  assert.equal(rowIds.size, rows.length);
  for (const course of records) {
    assert.equal(course.platform, "Microsoft Learn");
    assert(expected.has(course.url) && !links.has(course.url));
    links.add(course.url);
    const row = rows.find((item) => item.courseId === course.id);
    assert(row);
    assert(rowIds.delete(course.id));
    assert.equal(row.sourceUrl, course.url);
    assert.equal(row.publicationStatus, "published");
    assert.equal(row.ingestion?.sourceIdentity?.sourceId, MICROSOFT_SOURCE_ID);
    assert.equal(row.ingestion?.sourceIdentity?.providerCourseId, expected.get(course.url));
  }
  assert.equal(rowIds.size, 0);
};
const existing = courses.filter((course) => expected.has(course.url));
if (existing.length === expected.size && report.isolatedInserted === 0) {
  const ids = new Set(existing.map((course) => course.id));
  assertExactCohort(existing, evidence.filter((row) => ids.has(row.courseId)));
  console.log("already-present");
} else {
  assert.equal(existing.length, 0, "Partial overlap requires independent review");
  assert.equal(report.isolatedInserted, expected.size);
  const stagedCourses: Course[] = readJson(join(workspace, "accepted", "courses.json"));
  const stagedEvidence: Evidence[] = readJson(join(workspace, "accepted", "course-source-metadata.json"));
  assert.deepEqual(stagedCourses.slice(0, courses.length), courses);
  assert.deepEqual(stagedEvidence.slice(0, evidence.length), evidence);
  assertExactCohort(stagedCourses.slice(courses.length), stagedEvidence.slice(evidence.length));
  assert.equal(new Set(stagedCourses.map((course) => course.id)).size, stagedCourses.length);
  assert.equal(new Set(stagedEvidence.map((row) => row.courseId)).size, stagedEvidence.length);
  console.log("append-only");
}
