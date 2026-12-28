import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";

// Bind the exact two-file artifact to the current run/base and reviewed plan.
// No arbitrary path, extra files, or cohort from comment text.
const [mode] = process.argv.slice(2);
assert(process.argv.length === 3 && (mode === "digest" || mode === "verify"));
const { GITHUB_SHA: base, GITHUB_RUN_ID: run, GITHUB_RUN_ATTEMPT: attempt,
  EXPECTED_COHORT: cohort, RUNNER_TEMP: temp, EXPECTED_DIGEST: expected } = process.env;
assert.match(base ?? "", /^[a-f0-9]{40}$/);
assert.match(run ?? "", /^[0-9]+$/);
assert.equal(attempt, "1");
assert.equal(cohort, "batch-14");
assert(temp && resolve(temp) === temp);
const dir = join(temp, "review-snapshot");
assert(lstatSync(dir).isDirectory());
assert.equal(realpathSync(dir), join(realpathSync(temp), "review-snapshot"));
const files = ["course-source-metadata.json", "courses.json"];
assert.deepEqual(readdirSync(dir).sort(), files);
const count = 22;
const hash = data => createHash("sha256").update(data).digest("hex");
const digests = Object.fromEntries(files.map(file => {
  const path = join(dir, file);
  const stat = lstatSync(path);
  assert(stat.isFile() && stat.nlink === 1);
  const before = readFileSync(join("data", "normalized", file), "utf8");
  const raw = readFileSync(path);
  const after = raw.toString("utf8");
  assert(raw.equals(Buffer.from(after, "utf8")), "Snapshot must be exact UTF-8");
  assert(before.endsWith("\n]\n") && after.startsWith(before.slice(0, -3) + ",\n"),
    "Protected base byte prefix not preserved");
  const beforeItems = JSON.parse(before);
  const afterItems = JSON.parse(after);
  assert(Array.isArray(beforeItems) && Array.isArray(afterItems));
  assert.equal(afterItems.length, beforeItems.length + count);
  assert.deepEqual(afterItems.slice(0, beforeItems.length), beforeItems);
  return [file, hash(raw)];
}));
const digest = hash(JSON.stringify({base, run, cohort, count, digests}));
if (mode === "verify") assert.equal(digest, expected, "Snapshot digest does not match");
else console.log(digest);
