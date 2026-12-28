import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import {
  MICROSOFT_SOURCE_ID,
  MICROSOFT_REVISION,
  MICROSOFT_POLICY,
  microsoftBatchPaths,
  microsoftCanonicalCourseUrl,
  microsoftExpectedUid,
} from "./lib/microsoft-learn-source";

const mode = process.argv[4];
const registered = mode === "registered-first" || mode === "registered-replay";
const replay = mode === "registered-replay";
assert((mode === undefined && process.argv.length === 4) || (registered && process.argv.length === 5),
  "Expected workspace, exact cohort and optional registered stage");
const batch = process.argv[3];
assert(batch === "batch-6" || batch === "batch-8" || batch === "batch-9" || batch === "batch-12" || batch === "batch-13" || batch === "batch-14", "Unrecognized cohort");
assert(registered === (batch === "batch-12" || batch === "batch-13" || batch === "batch-14"), "Unrecognized cohort for validation mode");
if (registered) assert.equal(MICROSOFT_REVISION, "78abb8f2a6376c3d3448acb24722bf3800a77420");
const targetCount = batch === "batch-6" ? 20 : 22;
const expected = new Map(
  microsoftBatchPaths(batch).map((slug) => [
    microsoftCanonicalCourseUrl(slug),
    microsoftExpectedUid(slug),
  ])
);
assert.equal(expected.size, targetCount);
assert.equal(new Set(expected.values()).size, expected.size);
assert(![...expected.values()].includes(undefined));
const workspace = process.argv[2]!;
assert.match(workspace, registered && batch !== "batch-14" ? /^data\/staging\/cloud-registered\.[A-Za-z0-9]{8}$/ : /^data\/staging\/cloud-review\.[A-Za-z0-9]{8}$/);
const readJson = (relativePath: string) => JSON.parse(readFileSync(relativePath, "utf8"));
const report = readJson(join(workspace, "exports", replay ? "replay.json" : "report.json"));
assert.equal(report.sourceId, MICROSOFT_SOURCE_ID);
assert.equal(report.sourceRevision, MICROSOFT_REVISION);
assert.equal(report.microsoftBatch, batch);
assert.equal(report.sourcePaused, false);
assert.equal(report.sourceMode, "live");
assert.equal(report.asOf, new Date().toISOString().slice(0, 10));
assert.equal(report.isolatedPublished, expected.size);
assert.equal(report.normalized, expected.size);
assert.equal(report.decisionGradeManifestChanged, false);
assert.equal(report.seoOutputsChanged, false);
const digest = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
assert.deepEqual(report.productionDigests, {
  catalog: digest("data/normalized/courses.json"),
  metadata: digest("data/normalized/course-source-metadata.json"),
  manifest: digest("data/decision-grade-manifest.json"),
});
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
  sourceRevision?: string;
  sourceRecordDigest?: string;
  machineDecision?: { actor: string; policyId: string; policyVersion: string; candidateDigest: string; outcome: string };
  ingestion?: { sourceIdentity?: { sourceId: string; providerCourseId: string } };
};
const courses: Course[] = readJson("data/normalized/courses.json");
const evidence: Evidence[] = readJson("data/normalized/course-source-metadata.json");
const normalizedUrl = (value: string) => {
  const url = new URL(value);
  url.hash = "";
  if (url.pathname !== "/") url.pathname = url.pathname.replace(/\/$/, "");
  return url.toString();
};
const assertUniqueCatalog = (records: Course[], rows: Evidence[]) => {
  assert.equal(new Set(records.map((record) => record.id)).size, records.length);
  assert.equal(new Set(rows.map((row) => row.courseId)).size, rows.length);
  assert.equal(new Set(records.map((record) => normalizedUrl(record.url))).size, records.length);
  assert.equal(new Set(rows.map((row) => normalizedUrl(row.sourceUrl))).size, rows.length);
  assert.deepEqual(new Set(records.map((record) => record.id)), new Set(rows.map((row) => row.courseId)));
  const byId = new Map(rows.map((row) => [row.courseId, row]));
  for (const record of records) assert.equal(normalizedUrl(record.url), normalizedUrl(byId.get(record.id)!.sourceUrl));
  const identities = rows.flatMap((row) => row.ingestion?.sourceIdentity
    ? [JSON.stringify([row.ingestion.sourceIdentity.sourceId, row.ingestion.sourceIdentity.providerCourseId])]
    : []);
  assert.equal(new Set(identities).size, identities.length);
};
assertUniqueCatalog(courses, evidence);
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
    assert.equal(row.sourceRevision, MICROSOFT_REVISION);
    assert.match(row.sourceRecordDigest ?? "", /^[0-9a-f]{64}$/);
    assert.equal(row.machineDecision?.actor, MICROSOFT_POLICY.actor);
    assert.equal(row.machineDecision?.policyId, MICROSOFT_POLICY.policyId);
    assert.equal(row.machineDecision?.policyVersion, MICROSOFT_POLICY.policyVersion);
    assert.equal(row.machineDecision?.outcome, "publish");
    assert.match(row.machineDecision?.candidateDigest ?? "", /^[0-9a-f]{64}$/);
  }
  assert.equal(rowIds.size, 0);
};
const existing = courses.filter((course) => expected.has(course.url));
if ((!registered || (batch === "batch-14" && !replay)) && existing.length === expected.size && report.isolatedInserted === 0) {
  assert.equal(report.isolatedRefreshed + report.isolatedUnchanged, expected.size);
  const ids = new Set(existing.map((course) => course.id));
  assertExactCohort(existing, evidence.filter((row) => ids.has(row.courseId)));
  console.log("already-present");
} else {
  assert.equal(existing.length, 0, "Partial overlap requires independent review");
  assert(registered || batch === "batch-8" || batch === "batch-9", "Batch 6 is a no-op control only");
  assert.equal(report.isolatedInserted, replay ? 0 : expected.size);
  if (replay) {
    for (const count of [report.isolatedRefreshed, report.isolatedUnchanged]) assert(Number.isInteger(count) && count >= 0);
    assert.equal(report.isolatedRefreshed + report.isolatedUnchanged, expected.size);
  } else {
    assert.equal(report.isolatedRefreshed, 0);
    assert.equal(report.isolatedUnchanged, 0);
  }
  const stagedCourses: Course[] = readJson(join(workspace, "accepted", "courses.json"));
  const stagedEvidence: Evidence[] = readJson(join(workspace, "accepted", "course-source-metadata.json"));
  assert.deepEqual(stagedCourses.slice(0, courses.length), courses);
  assert.deepEqual(stagedEvidence.slice(0, evidence.length), evidence);
  assertExactCohort(stagedCourses.slice(courses.length), stagedEvidence.slice(evidence.length));
  assertUniqueCatalog(stagedCourses, stagedEvidence);
  console.log(replay ? "replay-unchanged" : "append-only");
}
