import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, lstatSync, realpathSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  MICROSOFT_SOURCE_ID, MICROSOFT_REVISION, MICROSOFT_POLICY,
  microsoftBatchPaths, microsoftCanonicalCourseUrl, microsoftExpectedUid
} from "./lib/microsoft-learn-source";

// Fixed staging-only aggregate. No arbitrary cohort inputs or accepted writes.
assert.equal(process.argv.length, 4);
const workspaces = process.argv.slice(2);
assert.notEqual(workspaces[0], workspaces[1]);
for (const workspace of workspaces) {
  assert.match(workspace, /^data\/staging\/cloud-registered\.[A-Za-z0-9]{8}$/);
  assert.equal(realpathSync(workspace), resolve(realpathSync("."), workspace));
}
const base = process.env.GITHUB_SHA ?? "";
const run = process.env.GITHUB_RUN_ID ?? "";
assert.match(base, /^[0-9a-f]{40}$/);
assert.match(run, /^[0-9]+$/);
assert.equal(process.env.GITHUB_RUN_ATTEMPT, "1");
const runnerTemp = process.env.RUNNER_TEMP;
assert(runnerTemp && resolve(runnerTemp) === runnerTemp);
const artifact = join(runnerTemp, "registered-aggregate");
assert.equal(realpathSync(artifact), join(realpathSync(runnerTemp), "registered-aggregate"));
assert(lstatSync(artifact).isDirectory());
assert.deepEqual(readdirSync(artifact), []);
const digest = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const courseFile = "courses.json";
const evidenceFile = "course-source-metadata.json";
const production = "data/normalized";
const manifest = "data/decision-grade-manifest.json";
const digests = { catalog: digest(join(production, courseFile)),
  metadata: digest(join(production, evidenceFile)), manifest: digest(manifest) };
const readJson = <T>(path: string) => JSON.parse(readFileSync(path, "utf8")) as T;

type Course = { id: string; url: string; platform: string };
type Evidence = {
  courseId: string; sourceUrl: string; publicationStatus: string;
  sourceRevision?: string; sourceRecordDigest?: string;
  machineDecision?: { actor: string; policyId: string; policyVersion: string; candidateDigest: string; outcome: string };
  ingestion?: { sourceIdentity?: { sourceId: string; providerCourseId: string } };
};
const courses = readJson<Course[]>(join(production, courseFile));
const rows = readJson<Evidence[]>(join(production, evidenceFile));
const allCourses = [...courses];
const allRows = [...rows];
const cohorts = ["batch-12", "batch-13"] as const;
const runs = new Set<string>();
const date = new Date().toISOString().slice(0, 10);
const unique = (values: unknown[]) => assert.equal(new Set(values).size, values.length, "Duplicate aggregate identity");
const summary: Array<{ cohort: string; firstRun: string; replayRun: string }> = [];
for (const [index, cohort] of cohorts.entries()) {
  const workspace = workspaces[index];
  const context = readJson<Record<string, string>>(join(workspace, "exports", "context.json"));
  assert.deepEqual(context, {base, run, cohort});
  const first = join(workspace, "exports", "first");
  const accepted = join(workspace, "accepted");
  const reports = ["report.json", "replay.json"].map(name => readJson<Record<string, unknown>>(join(workspace, "exports", name)));
  for (const [phase, report] of reports.entries()) {
    assert.equal(report.sourceId, MICROSOFT_SOURCE_ID);
    assert.equal(report.sourceRevision, MICROSOFT_REVISION);
    assert.equal(report.microsoftBatch, cohort);
    assert.equal(report.sourceMode, "live");
    assert.equal(report.asOf, date);
    assert.deepEqual(report.productionDigests, digests);
    assert.equal(report.sourcePaused, false);
    for (const field of ["discovered", "valid", "normalized", "isolatedPublished"]) assert.equal(report[field], 22);
    for (const field of ["quarantined", "confirmedWithdrawals", "isolatedUpdated"]) assert.equal(report[field], 0);
    for (const field of ["productionTargetsChanged", "decisionGradeManifestChanged", "seoOutputsChanged"]) assert.equal(report[field], false);
    assert.equal(report.isolatedInserted, phase === 0 ? 22 : 0);
    const refreshed = report.isolatedRefreshed;
    const unchanged = report.isolatedUnchanged;
    assert(typeof refreshed === "number" && Number.isInteger(refreshed) && refreshed >= 0);
    assert(typeof unchanged === "number" && Number.isInteger(unchanged) && unchanged >= 0);
    assert.equal(refreshed + unchanged, phase === 0 ? 0 : 22);
    assert(typeof report.runId === "string" && /^[a-zA-Z0-9-]+$/.test(report.runId));
    assert(!runs.has(report.runId), "Repeated run identity");
    runs.add(report.runId);
  }
  summary.push({ cohort, firstRun: reports[0].runId as string, replayRun: reports[1].runId as string });
  const firstCourses = readJson<Course[]>(join(first, courseFile));
  const firstRows = readJson<Evidence[]>(join(first, evidenceFile));
  assert.deepEqual(readFileSync(join(first, courseFile)), readFileSync(join(accepted, courseFile)));
  const replayRows = readJson<Evidence[]>(join(accepted, evidenceFile));
  const identities = (evidence: Evidence[]) => evidence.map(row => [row.courseId, row.sourceUrl,
    row.publicationStatus, row.sourceRevision, row.sourceRecordDigest, row.ingestion?.sourceIdentity]);
  assert.deepEqual(identities(firstRows), identities(replayRows));
  assert.deepEqual(firstCourses.slice(0, courses.length), courses);
  assert.deepEqual(firstRows.slice(0, rows.length), rows);
  assert.deepEqual(replayRows.slice(0, rows.length), rows);
  const added = firstCourses.slice(courses.length);
  const addedRows = firstRows.slice(rows.length);
  assert.equal(added.length, 22);
  assert.equal(addedRows.length, 22);
  const expected = new Map(microsoftBatchPaths(cohort).map(slug => [
    microsoftCanonicalCourseUrl(slug), microsoftExpectedUid(slug)]));
  assert.equal(expected.size, 22);
  const byId = new Map(addedRows.map(row => [row.courseId, row]));
  assert.equal(byId.size, 22);
  for (const course of added) {
    const row = byId.get(course.id);
    assert(row && expected.has(course.url));
    assert.equal(course.platform, "Microsoft Learn");
    assert.equal(row.sourceUrl, course.url);
    assert.equal(row.publicationStatus, "published");
    assert.equal(row.sourceRevision, MICROSOFT_REVISION);
    assert.match(row.sourceRecordDigest ?? "", /^[0-9a-f]{64}$/);
    assert.equal(row.machineDecision?.actor, MICROSOFT_POLICY.actor);
    assert.equal(row.machineDecision?.policyId, MICROSOFT_POLICY.policyId);
    assert.equal(row.machineDecision?.policyVersion, MICROSOFT_POLICY.policyVersion);
    assert.equal(row.machineDecision?.outcome, "publish");
    assert.match(row.machineDecision?.candidateDigest ?? "", /^[0-9a-f]{64}$/);
    assert.equal(row.ingestion?.sourceIdentity?.sourceId, MICROSOFT_SOURCE_ID);
    assert.equal(row.ingestion?.sourceIdentity?.providerCourseId, expected.get(course.url));
    expected.delete(course.url);
    byId.delete(course.id);
  }
  assert.equal(expected.size, 0);
  assert.equal(byId.size, 0);
  allCourses.push(...added);
  allRows.push(...addedRows);
}
const normalizedUrl = (value: string) => {
  const url = new URL(value); url.hash = "";
  if (url.pathname !== "/") url.pathname = url.pathname.replace(/\/$/, "");
  return url.toString();
};
assert.equal(allCourses.length, courses.length + 44);
assert.equal(allRows.length, rows.length + 44);
unique(allCourses.map(course => course.id));
unique(allRows.map(row => row.courseId));
unique(allCourses.map(course => normalizedUrl(course.url)));
unique(allRows.map(row => normalizedUrl(row.sourceUrl)));
unique(allRows.flatMap(row => row.ingestion?.sourceIdentity ?
  [JSON.stringify([row.ingestion.sourceIdentity.sourceId, row.ingestion.sourceIdentity.providerCourseId])] : []));
const byId = new Map(allRows.map(row => [row.courseId, row]));
assert.equal(byId.size, allCourses.length);
for (const course of allCourses) assert.equal(normalizedUrl(course.url), normalizedUrl(byId.get(course.id)!.sourceUrl));
assert.deepEqual({catalog: digest(join(production, courseFile)), metadata: digest(join(production, evidenceFile)),
  manifest: digest(manifest)}, digests);
const appendOnly = (file: string, value: unknown[]) => {
  const before = readFileSync(join(production, file), "utf8");
  const after = JSON.stringify(value, null, 2) + "\n";
  assert(before.endsWith("\n]\n") && after.startsWith(before.slice(0, -3) + ",\n"),
    "Protected base byte prefix not preserved");
  return after;
};
const outputCourses = appendOnly(courseFile, allCourses);
const outputRows = appendOnly(evidenceFile, allRows);
writeFileSync(join(artifact, courseFile), outputCourses, {flag:"wx"});
writeFileSync(join(artifact, evidenceFile), outputRows, {flag:"wx"});
console.log(JSON.stringify({base, run, date, summary, count:44,
  digests: {catalog: digest(join(artifact, courseFile)), metadata: digest(join(artifact, evidenceFile))}}));
