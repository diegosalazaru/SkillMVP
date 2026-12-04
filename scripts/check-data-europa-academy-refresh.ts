import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join,resolve } from "node:path";

import catalog from "../data/normalized/courses.json";
import metadata from "../data/normalized/course-source-metadata.json";
import { reportAcademyRefresh } from "./lib/data-europa-academy-refresh";

const digest = "a".repeat(64);
const now = new Date("2026-12-04T10:00:30.000Z");
const selected = catalog.filter((row) => row.id.startsWith("data-europa-academy-"));
assert.equal(selected.length,4);
const actual = metadata.find((row) => row.courseId === selected[0].id);
assert.ok(actual && "exportEvidence" in actual && actual.exportEvidence && "rightsSha256" in actual.exportEvidence);
// Synthetic timestamp envelopes over the actual release cohort are offline fixtures only.
const snapshot = {
  version:"data-europa-academy/1",observedOn:"2026-12-04",exportRows:11,
  exportSha256:digest,csvSha256:digest,
  rightsSha256:actual.exportEvidence.rightsSha256,handbookSha256:actual.exportEvidence.handbookSha256,
  records:selected.map((row) => {
    const source = metadata.find((candidate) => candidate.courseId === row.id);
    assert.ok(source && "lessonCount" in source);
    return {id:row.id.slice("data-europa-academy-".length),title:row.title,url:row.url,
      level:row.level,lessonCount:source.lessonCount,pageSha256:digest};
  })
};
const evidence = {version:"data-europa-academy-refresh-evidence/1",
  startedAt:"2026-12-04T10:00:00.000Z",completedAt:"2026-12-04T10:00:20.000Z",snapshot};
const run = (input?: unknown) => reportAcademyRefresh({catalog,metadata,evidence:input,now});
const good = run(evidence);
assert.equal(good.status,"unchanged");
assert.equal(good.readyForReview,true);
assert.equal(good.records.length,4);
assert.ok(good.records.every((record) => record.status === "unchanged"));
assert.equal(good.productionWrites,false);
assert.equal(good.withdrawalInferred,false);

const changed = run({...evidence,snapshot:{...snapshot,records:[
  {...snapshot.records[0], title:"Source title changed",level:"intermediate",lessonCount:20},...snapshot.records.slice(1)
]}});
assert.equal(changed.status,"changed");
assert.equal(changed.readyForReview,false);
assert.deepEqual(changed.records[0].changes.map((change) => change.field),["title","level","lessonCount"]);
for (const input of [undefined, {...evidence,snapshot:{...snapshot,records:snapshot.records.slice(1)}},
  {...evidence,snapshot:{...snapshot,rightsSha256:digest}}]) {
  const unknown = run(input);
  assert.equal(unknown.status,"indeterminate");
  assert.equal(unknown.readyForReview,false);
  assert.equal(unknown.withdrawalInferred,false);
  assert.equal(unknown.productionWrites,false);
}
assert.throws(() => run(snapshot)); // legacy date-only evidence is not current timing proof.
for (const fork of [
  {startedAt:"2026-12-04T10:00:24.000Z"},
  {startedAt:"2026-12-04T09:00:00.000Z"},
  {startedAt:"2026-12-04T09:00:00.000Z",completedAt:"2026-12-04T09:00:20.000Z"},
  {completedAt:"2026-12-04T10:00:40.000Z"},
  {startedAt:"2026-12-03T23:59:55.000Z",completedAt:"2026-12-04T00:00:15.000Z"},
]) assert.throws(() => run({...evidence,...fork}), /capture window/);
assert.throws(() => run({...evidence,snapshot:{...snapshot,records:[
  {...snapshot.records[0],url:snapshot.records[1].url},...snapshot.records.slice(1)
]}}), /Contradictory/);
assert.throws(() => run({...evidence,snapshot:{...snapshot,records:[snapshot.records[1],...snapshot.records.slice(1)]}}),
  /duplicate ID/);
assert.throws(() => reportAcademyRefresh({catalog,metadata:metadata.filter((item) => item.courseId!==selected[0].id),evidence,now}),
  /exact published release/);
assert.throws(() => reportAcademyRefresh({catalog,metadata:metadata.map((item) =>
  item.courseId===selected[0].id ? {...item, publicationStatus:"source_blocked"} : item),evidence,now}),
  /generation or verified provenance/);

const protectedFiles = ["data/normalized/courses.json","data/normalized/course-source-metadata.json",
  "data/decision-grade-manifest.json","app/sitemap.ts"];
const before = protectedFiles.map((file) => readFileSync(file));
const fixture = mkdtempSync(join(tmpdir(),"academy-refresh-check-"));
try {
  const cli = (args: string[]) => spawnSync(process.execPath,[
    "--import",resolve("node_modules/tsx/dist/loader.mjs"),"scripts/refresh-data-europa-academy.ts",...args
  ],{encoding:"utf8"});
  const absent = cli(["--evidence",join(fixture,"absent.json")]);
  assert.equal(absent.status,0);
  assert.equal(JSON.parse(absent.stdout).readyForReview,false);
  const empty = join(fixture,"empty.json");
  writeFileSync(empty,"");
  assert.equal(JSON.parse(cli(["--evidence",empty]).stdout).status,"indeterminate");
  const invalid = cli(["--live"]);
  assert.equal(invalid.status,1);
  assert.equal(invalid.stdout,"");
  const oversized = join(fixture,"over.json");
  writeFileSync(oversized,"a".repeat(16_385));
  const rejected = cli(["--evidence",oversized]);
  assert.equal(rejected.status,1);
  assert.equal(rejected.stdout,"");
} finally {
  rmSync(fixture,{recursive:true,force:true});
}
protectedFiles.forEach((file,i)=>assert.deepEqual(readFileSync(file),before[i]));
console.log("Academy refresh offline checks passed: exact release, timing, complete/changed/indeterminate, no writes or withdrawal.");
