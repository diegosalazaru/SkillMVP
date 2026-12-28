import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmdirSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import {
  applyMachinePublicationPolicy,
  atomicCompanionPaths,
  createWriteBoundary,
  ingestCandidateInput,
  promoteCandidates,
  validateCandidateBatch,
  withdrawAcceptedBySourceIdentity,
  writeJsonAtomic
} from "./lib/candidate-pipeline";
import {
  isSourceWideAnomaly,
  reconcileWithdrawalState
} from "./lib/authorized-cycle";
import {
  buildMitOcxCandidateInput,
  fetchMitOcxCourses,
  MitOcxResource,
  MIT_OCW_POLICY,
  MIT_OCW_SOURCE_ID
} from "./lib/mit-learn-ocw";

import {
  buildMicrosoftLearnCandidateInput,
  fetchMicrosoftLearnPaths,
  MICROSOFT_POLICY,
  MICROSOFT_SOURCE_ID,
  microsoftCanonicalCourseUrl,
  MICROSOFT_PRICING_VERIFIED_AT,
  MICROSOFT_REVISION,
  parseMicrosoftLearningPath,
  microsoftBatchPaths,
  microsoftExpectedUid,
  readMicrosoftBatch
} from "./lib/microsoft-learn-source";

import {
  classifyMicrosoftRefresh,
  resolveLicensedMicrosoftRevision,
  refreshAcceptedMicrosoftRecords,
  selectAcceptedMicrosoftRecords
} from "./lib/microsoft-learn-refresh";

import {
  ACADEMY_POLICY, buildAcademyCandidates, parseAcademySnapshot
} from "./lib/data-europa-academy";

const testAcademySource = () => {
  const asOf = "2026-12-04";
  const decidedAt = asOf + "T12:00:00.000Z";
  const d = "a".repeat(64);
  const records = [
    ["10702", "improving-open-data-and-metadata-quality", "Improving open data and metadata quality", 6],
    ["10705", "including-data-your-communication", "Including data in your communication", 10],
    ["10706", "introducing-data-visualisation", "Introducing data visualisation", 10],
    ["10707", "inspiring-through-data-visualisation", "Inspiring through data visualisation", 8]
  ].map(([id, slug, title, lessonCount]) => ({
    id, title, lessonCount, url: "https://data.europa.eu/en/academy/" + slug,
    level: id === "10702" ? "advanced" : "beginner", pageSha256: d
  }));
  const snapshot = { version: "data-europa-academy/1", observedOn: asOf, exportRows: 11,
    exportSha256:d, csvSha256:d, rightsSha256:d, handbookSha256:d, records };
  assert.throws(() => parseAcademySnapshot(snapshot, "2026-12-05"), /fresh UTC/);
  assert.throws(() => parseAcademySnapshot({...snapshot, records: records.slice(1)}, asOf));
  assert.throws(() => parseAcademySnapshot({...snapshot, records: [records[1],...records.slice(1)]}, asOf), /exactly/);
  assert.throws(() => parseAcademySnapshot({...snapshot, records: [{...records[0],url: records[0].url + "/"},...records.slice(1)]}, asOf), /canonical URL/);
  assert.throws(() => parseAcademySnapshot({...snapshot, records: [{...records[0],lessonCount: 9},...records.slice(1)]}, asOf), /lesson count/);
  assert.throws(() => parseAcademySnapshot({...snapshot, records: [{...records[0],level: "beginner"},...records.slice(1)]}, asOf),
    /level differs from the reviewed scope/);
  assert.throws(() => parseAcademySnapshot({...snapshot, records: [...records.slice(0,3),{...records[3],level: "intermediate"}]}, asOf),
    /level differs from the reviewed scope/);
  const batch = ingestCandidateInput(buildAcademyCandidates(parseAcademySnapshot(snapshot, asOf), {
    asOf, receivedAt: decidedAt, batchId: "academy-test"
  }));
  const result = applyMachinePublicationPolicy(batch, {asOf, decidedAt, policy: ACADEMY_POLICY});
  assert.equal(result.candidates.filter((r) => r.machineDecision?.outcome === "publish").length, 4);
  const wrongPolicy = applyMachinePublicationPolicy(batch, {
    asOf, decidedAt, policy: {...ACADEMY_POLICY, allowedSourceType: "official_provider_api"}
  });
  assert.ok(wrongPolicy.candidates.every((r) => r.machineDecision?.outcome === "quarantine"));
  assert.ok(result.candidates.every((r) => r.humanReview == null &&
    (r.course as {certificate: unknown}).certificate == null));
};

const AS_OF = "2026-09-21";
const DECIDED_AT = `${AS_OF}T12:34:56.000Z`;

const resource = (
  id: number,
  overrides: Partial<MitOcxResource> = {}
): MitOcxResource => ({
  id,
  title: `Source course ${id}`,
  url: `https://ocw.mit.edu/courses/fixture-${id}/`,
  last_modified: "2026-09-20T12:00:00Z",
  published: true,
  free: true,
  license_cc: true,
  resource_type: "course",
  platform: { code: "ocw", name: "MIT OpenCourseWare" },
  offered_by: { code: "ocw", name: "MIT OpenCourseWare" },
  topics: [{ id: 1, name: "Business & Management", parent: null }],
  ocw_topics: ["Management"],
  runs: [{ published: true }],
  ...overrides
});

const makeDecidedBatch = (resources: unknown[]) =>
  applyMachinePublicationPolicy(
    ingestCandidateInput(
      buildMitOcxCandidateInput(resources, {
        asOf: AS_OF,
        receivedAt: DECIDED_AT,
        batchId: "authorized-ingestion-regression"
      })
    ),
    { asOf: AS_OF, decidedAt: DECIDED_AT, policy: MIT_OCW_POLICY }
  );

const readJson = <T>(path: string): T =>
  JSON.parse(readFileSync(path, "utf8")) as T;

const runCli = (
  cwd: string,
  args: string[],
  extraEnvironment: Record<string, string> = {},
  preload?: string
) =>
  spawnSync(
    process.execPath,
    [
      "--import", resolve("node_modules/tsx/dist/loader.mjs"),
      ...(preload ? ["--import", pathToFileURL(preload).href] : []),
      resolve("scripts/run-authorized-ingestion.ts"),
      ...args
    ],
    {
      cwd,
      encoding: "utf8",
      env: {
        ...process.env,
        SKILLMVP_MIT_LEARN_LIVE_ACCESS_AUTHORIZED: "0",
        ...extraEnvironment
      }
    }
  );

const prepareCliFixture = (root: string) => {
  mkdirSync(join(root, "data", "normalized"), { recursive: true });
  mkdirSync(join(root, "data", "staging"), { recursive: true });
  copyFileSync(
    resolve("data/normalized/courses.json"),
    join(root, "data", "normalized", "courses.json")
  );
  copyFileSync(
    resolve("data/normalized/course-source-metadata.json"),
    join(root, "data", "normalized", "course-source-metadata.json")
  );
  copyFileSync(
    resolve("data/decision-grade-manifest.json"),
    join(root, "data", "decision-grade-manifest.json")
  );
};

const protectedBytes = (root: string) => ({
  catalog: readFileSync(join(root, "data", "normalized", "courses.json")),
  metadata: readFileSync(
    join(root, "data", "normalized", "course-source-metadata.json")
  ),
  manifest: readFileSync(join(root, "data", "decision-grade-manifest.json"))
});

const assertProtectedBytesEqual = (
  left: ReturnType<typeof protectedBytes>,
  right: ReturnType<typeof protectedBytes>
) => {
  assert.deepEqual(right.catalog, left.catalog);
  assert.deepEqual(right.metadata, left.metadata);
  assert.deepEqual(right.manifest, left.manifest);
};

const removeDirectoryLink = (path: string) => {
  if (process.platform === "win32") rmdirSync(path);
  else unlinkSync(path);
};

const testMicrosoftSource = async () => {
  const sample = [
    "### YamlMime:LearningPath",
    "uid: learn.sample",
    "metadata:",
    "  gs-retired.data: null",
    "  title: Nested metadata is not the title",
    "title: 'Official title: Example'",
    "levels: ",
    "- beginner",
    "roles:",
    "- student"
  ].join("\n");
  assert.deepEqual(parseMicrosoftLearningPath(sample), {
    uid: "learn.sample", title: "Official title: Example", level: "beginner"
  });
  assert.equal(parseMicrosoftLearningPath(sample + "\nhidden: true"), null);
  assert.equal(parseMicrosoftLearningPath(sample + '\n"hidden": true'), null);
  assert.equal(parseMicrosoftLearningPath(sample + "\nhidden : true"), null);
  assert.equal(parseMicrosoftLearningPath(sample + "\n<<: *hidden"), null);
  assert.equal(parseMicrosoftLearningPath(sample.replace("  gs-retired.data: null", '  "gs-retired.data": true')), null);
  assert.equal(parseMicrosoftLearningPath(sample.replace("- beginner", "- beginner\n# between alternatives\n- advanced")), null);
  assert.equal(parseMicrosoftLearningPath(sample + "\nuid: learn.duplicate"), null);
  assert.equal(parseMicrosoftLearningPath(sample.replace("data: null", "data: 2026")), null);
  assert.equal(parseMicrosoftLearningPath(sample.replace("- beginner", "- beginner\n- advanced")), null);
  assert.equal(parseMicrosoftLearningPath(sample.replace("learn.sample", "*alias")), null);
  const seen: string[] = [];
  const observed = await fetchMicrosoftLearnPaths({
    limit: 25,
    fetchImpl: (async (input, config) => {
      const url = new URL(String(input));
      seen.push(String(input));
      assert.equal(config?.redirect, "manual");
      if (config?.method === "HEAD") {
        assert.equal(url.host, "learn.microsoft.com");
        return new Response(null, { status: url.pathname.includes("/ai-fluency/") ? 301 : 200 });
      }
      assert.equal(url.host, "raw.githubusercontent.com");
      assert.ok(url.pathname.includes("/MicrosoftDocs/learn/" + MICROSOFT_REVISION + "/learn-pr/paths/"));
      const slug = url.pathname.split("/").at(-2);
      const body = sample.replace("learn.sample", "learn.mock." + slug);
      return new Response(url.pathname.includes("/ai-center-excellence/") ? body + "\nhidden: true" : body);
    }) as typeof fetch
  });
  assert.equal(observed.response.results.length, 22);
  assert.equal(observed.response.count, 20);
  assert.equal(seen.length, 43);
  const asOf = MICROSOFT_PRICING_VERIFIED_AT;
  const decidedAt = asOf + "T12:34:56.000Z";
  const input = buildMicrosoftLearnCandidateInput(observed.response.results, {
    asOf, receivedAt: decidedAt, batchId: "microsoft-licensed-source-regression"
  });
  const result = applyMachinePublicationPolicy(ingestCandidateInput(input), {
    asOf, decidedAt, policy: MICROSOFT_POLICY
  });
  assert.equal(result.candidates.filter((c) => c.machineDecision?.outcome === "publish").length, 20);
  assert.equal(result.candidates.filter((c) => c.machineDecision?.outcome === "quarantine").length, 2);
  assert.ok(result.candidates.every((c) => c.humanReview == null));
  const wrongSourceType = applyMachinePublicationPolicy(ingestCandidateInput(input), {
    asOf, decidedAt, policy: { ...MICROSOFT_POLICY, allowedSourceType: "official_provider_api" }
  });
  assert.ok(wrongSourceType.candidates.every((c) => c.machineDecision?.outcome === "quarantine"));
};

const testMicrosoftBatchSelection = async () => {
  const canary = microsoftBatchPaths("canary");
  const second = microsoftBatchPaths("batch-2");
  const third = microsoftBatchPaths("batch-3");
  const fourth = microsoftBatchPaths("batch-4");
  assert.equal(readMicrosoftBatch(), "canary");
  assert.equal(readMicrosoftBatch("batch-3"), "batch-3");
  assert.equal(readMicrosoftBatch("batch-4"), "batch-4");
  const fifth = microsoftBatchPaths("batch-5");
  assert.equal(readMicrosoftBatch("batch-5"), "batch-5");
  const sixth = microsoftBatchPaths("batch-6");
  assert.equal(readMicrosoftBatch("batch-6"), "batch-6");
  const seventh = microsoftBatchPaths("batch-7");
  assert.equal(readMicrosoftBatch("batch-7"), "batch-7");
  const eighth = microsoftBatchPaths("batch-8");
  assert.equal(readMicrosoftBatch("batch-8"), "batch-8");
  const ninth = microsoftBatchPaths("batch-9");
  const tenth = microsoftBatchPaths("batch-10");
  const eleventh = microsoftBatchPaths("batch-11");
  assert.equal(readMicrosoftBatch("batch-9"), "batch-9");
  assert.equal(readMicrosoftBatch("batch-10"), "batch-10");
  assert.equal(readMicrosoftBatch("batch-11"), "batch-11");
  const twelfth = microsoftBatchPaths("batch-12");
  const thirteenth = microsoftBatchPaths("batch-13");
  assert.equal(readMicrosoftBatch("batch-12"), "batch-12");
  assert.equal(readMicrosoftBatch("batch-13"), "batch-13");
  const fourteenth = microsoftBatchPaths("batch-14");
  assert.equal(readMicrosoftBatch("batch-14"), "batch-14");
  assert.throws(() => readMicrosoftBatch("batch-15"), /Unknown Microsoft batch/);
  assert.equal(new Set([...canary, ...second, ...third, ...fourth, ...fifth, ...sixth, ...seventh, ...eighth, ...ninth, ...tenth, ...eleventh, ...twelfth, ...thirteenth, ...fourteenth]).size, 298);
  assert.equal(new Set([...second, ...third, ...fourth, ...fifth, ...sixth, ...seventh, ...eighth, ...ninth, ...tenth, ...eleventh, ...twelfth, ...thirteenth, ...fourteenth].map(microsoftExpectedUid)).size, 276);
  assert.equal(new Set([...canary, ...second, ...third, ...fourth, ...fifth, ...sixth, ...seventh, ...eighth, ...ninth, ...tenth, ...eleventh, ...twelfth, ...thirteenth]).size, 276);
  assert.equal(new Set([...second, ...third, ...fourth, ...fifth, ...sixth, ...seventh, ...eighth, ...ninth, ...tenth, ...eleventh, ...twelfth, ...thirteenth].map(microsoftExpectedUid)).size, 254);
  assert.equal(new Set([...canary, ...second, ...third, ...fourth, ...fifth, ...sixth, ...seventh, ...eighth, ...ninth, ...tenth, ...eleventh]).size, 232);
  assert.equal(new Set([...second, ...third, ...fourth, ...fifth, ...sixth, ...seventh, ...eighth, ...ninth, ...tenth, ...eleventh].map(microsoftExpectedUid)).size, 210);
  assert.equal(eighth.length, 22);
  assert.equal(new Set([...canary, ...second, ...third, ...fourth, ...fifth, ...sixth, ...seventh, ...eighth]).size, 166);
  assert.equal(new Set([...second, ...third, ...fourth, ...fifth, ...sixth, ...seventh, ...eighth].map(microsoftExpectedUid)).size, 144);
  assert.ok(eighth.every((slug) => !!microsoftExpectedUid(slug)));
  assert.equal(seventh.length, 22);
  assert.equal(new Set([...canary, ...second, ...third, ...fourth, ...fifth, ...sixth, ...seventh]).size, 144);
  assert.equal(new Set([...second, ...third, ...fourth, ...fifth, ...sixth, ...seventh].map(microsoftExpectedUid)).size, 122);
  assert.ok(seventh.every((slug) => !!microsoftExpectedUid(slug)));
  assert.equal(sixth.length, 20);
  assert.equal(new Set([...canary, ...second, ...third, ...fourth, ...fifth, ...sixth]).size, 122);
  assert.equal(new Set([...second, ...third, ...fourth, ...fifth, ...sixth].map(microsoftExpectedUid)).size, 100);
  assert.equal(fifth.length, 20);
  assert.equal(new Set([...canary, ...second, ...third, ...fourth, ...fifth]).size, 102);
  assert.equal(new Set([...second, ...third, ...fourth, ...fifth].map(microsoftExpectedUid)).size, 80);
  assert.equal(canary.length, 22);
  assert.equal(second.length, 20);
  assert.equal(third.length, 20);
  assert.equal(new Set([...canary, ...second, ...third]).size, 62);
  assert.equal(new Set([...second, ...third].map(microsoftExpectedUid)).size, 40);
  assert.equal(fourth.length, 20);
  assert.equal(new Set([...canary, ...second, ...third, ...fourth]).size, 82);
  assert.equal(new Set([...second, ...third, ...fourth].map(microsoftExpectedUid)).size, 60);
  let requests = 0;
  const observed = await fetchMicrosoftLearnPaths({
    limit: 50, batch: "batch-2",
    fetchImpl: (async (input, config) => {
      requests++;
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const slug = second.find((s) => String(input).includes("/" + s + "/index.yml"))!;
      assert.ok(slug);
      const uid = slug === second[0] ? "learn.substituted" : microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.deepEqual(observed.response.results.map((r) => r.slug), second);
  assert.equal(observed.response.count, 19);
  assert.ok(requests <= 80);
  const disallowFetch = (async () => { throw new Error("transport must not run"); }) as typeof fetch;
  await assert.rejects(() => fetchMicrosoftLearnPaths({
    limit: 20, batch: "batch-2", acceptedSlugs: [canary[0]], fetchImpl: disallowFetch
  }), /Invalid bounded/);

  const seventhObservations = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-7",
    fetchImpl: (async (input, config) => {
      assert.equal(config?.redirect, "manual");
      const slug = seventh.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(seventhObservations.response.count, 22);
  assert.equal(seventhObservations.attempts, 44);
  assert.deepEqual(seventhObservations.response.results.map((r) => r.slug), seventh);
  for (const limit of [20, 21]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit, batch: "batch-7", fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  for (const invalid of [seventh.slice(1), [sixth[0], ...seventh.slice(1)], [seventh[1], ...seventh.slice(1)]]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit: 22, batch: "batch-7", acceptedSlugs: invalid, fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  const seventhSubstituted = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-7",
    fetchImpl: (async (input, config) => {
      const slug = seventh.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = slug === seventh[0] ? "learn.substituted" : microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(seventhSubstituted.response.count, 21);
  assert.equal(seventhSubstituted.response.results[0].reason, "unsupported_source_yaml");

  const eighthObservations = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-8",
    fetchImpl: (async (input, config) => {
      assert.equal(config?.redirect, "manual");
      const slug = eighth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(eighthObservations.response.count, 22);
  assert.equal(eighthObservations.attempts, 44);
  assert.deepEqual(eighthObservations.response.results.map((r) => r.slug), eighth);
  for (const limit of [20, 21]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit, batch: "batch-8", fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  for (const invalid of [eighth.slice(1), [seventh[0], ...eighth.slice(1)], [eighth[1], ...eighth.slice(1)]]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit: 22, batch: "batch-8", acceptedSlugs: invalid, fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  const eighthSubstituted = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-8",
    fetchImpl: (async (input, config) => {
      const slug = eighth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = slug === eighth[0] ? "learn.substituted" : microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(eighthSubstituted.response.count, 21);
  assert.equal(eighthSubstituted.response.results[0].reason, "unsupported_source_yaml");

  assert.equal(ninth.length, 22);
  assert.ok(ninth.every((slug) => !!microsoftExpectedUid(slug)));
  const ninthObservations = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-9",
    fetchImpl: (async (input, config) => {
      assert.equal(config?.redirect, "manual");
      const slug = ninth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(ninthObservations.response.count, 22);
  assert.equal(ninthObservations.attempts, 44);
  assert.deepEqual(ninthObservations.response.results.map((r) => r.slug), ninth);
  for (const limit of [20, 21]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit, batch: "batch-9", fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  for (const invalid of [ninth.slice(1), [eighth[0], ...ninth.slice(1)], [ninth[1], ...ninth.slice(1)]]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit: 22, batch: "batch-9", acceptedSlugs: invalid, fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  const ninthSubstituted = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-9",
    fetchImpl: (async (input, config) => {
      const slug = ninth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = slug === ninth[0] ? "learn.substituted" : microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(ninthSubstituted.response.count, 21);
  assert.equal(ninthSubstituted.response.results[0].reason, "unsupported_source_yaml");

  assert.equal(tenth.length, 22);
  assert.ok(tenth.every((slug) => !!microsoftExpectedUid(slug)));
  const tenthObservations = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-10",
    fetchImpl: (async (input, config) => {
      assert.equal(config?.redirect, "manual");
      const slug = tenth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(tenthObservations.response.count, 22);
  assert.equal(tenthObservations.attempts, 44);
  assert.deepEqual(tenthObservations.response.results.map((r) => r.slug), tenth);
  for (const limit of [20, 21]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit, batch: "batch-10", fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  for (const invalid of [tenth.slice(1), [ninth[0], ...tenth.slice(1)], [tenth[1], ...tenth.slice(1)]]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit: 22, batch: "batch-10", acceptedSlugs: invalid, fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  const tenthSubstituted = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-10",
    fetchImpl: (async (input, config) => {
      const slug = tenth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = slug === tenth[0] ? "learn.substituted" : microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(tenthSubstituted.response.count, 21);
  assert.equal(tenthSubstituted.response.results[0].reason, "unsupported_source_yaml");

  assert.equal(eleventh.length, 22);
  assert.ok(eleventh.every((slug) => !!microsoftExpectedUid(slug)));
  const eleventhObservations = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-11",
    fetchImpl: (async (input, config) => {
      assert.equal(config?.redirect, "manual");
      const slug = eleventh.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(eleventhObservations.response.count, 22);
  assert.equal(eleventhObservations.attempts, 44);
  assert.deepEqual(eleventhObservations.response.results.map((r) => r.slug), eleventh);
  for (const limit of [20, 21]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit, batch: "batch-11", fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  for (const invalid of [eleventh.slice(1), [tenth[0], ...eleventh.slice(1)], [eleventh[1], ...eleventh.slice(1)]]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit: 22, batch: "batch-11", acceptedSlugs: invalid, fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  const eleventhSubstituted = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-11",
    fetchImpl: (async (input, config) => {
      const slug = eleventh.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = slug === eleventh[0] ? "learn.substituted" : microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(eleventhSubstituted.response.count, 21);
  assert.equal(eleventhSubstituted.response.results[0].reason, "unsupported_source_yaml");

  assert.equal(twelfth.length, 22);
  assert.ok(twelfth.every((slug) => !!microsoftExpectedUid(slug)));
  const twelfthObservations = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-12",
    fetchImpl: (async (input, config) => {
      assert.equal(config?.redirect, "manual");
      const slug = twelfth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(twelfthObservations.response.count, 22);
  assert.equal(twelfthObservations.attempts, 44);
  assert.deepEqual(twelfthObservations.response.results.map((r) => r.slug), twelfth);
  for (const limit of [20, 21]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit, batch: "batch-12", fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  for (const invalid of [twelfth.slice(1), [eleventh[0], ...twelfth.slice(1)], [twelfth[1], ...twelfth.slice(1)]]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit: 22, batch: "batch-12", acceptedSlugs: invalid, fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  const twelfthSubstituted = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-12",
    fetchImpl: (async (input, config) => {
      const slug = twelfth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = slug === twelfth[0] ? "learn.substituted" : microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(twelfthSubstituted.response.count, 21);
  assert.equal(twelfthSubstituted.response.results[0].reason, "unsupported_source_yaml");

  assert.equal(thirteenth.length, 22);
  assert.ok(thirteenth.every((slug) => !!microsoftExpectedUid(slug)));
  const thirteenthObservations = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-13",
    fetchImpl: (async (input, config) => {
      assert.equal(config?.redirect, "manual");
      const slug = thirteenth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(thirteenthObservations.response.count, 22);
  assert.equal(thirteenthObservations.attempts, 44);
  assert.deepEqual(thirteenthObservations.response.results.map((r) => r.slug), thirteenth);
  for (const limit of [20, 21]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit, batch: "batch-13", fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  for (const invalid of [thirteenth.slice(1), [twelfth[0], ...thirteenth.slice(1)], [thirteenth[1], ...thirteenth.slice(1)]]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit: 22, batch: "batch-13", acceptedSlugs: invalid, fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  const thirteenthSubstituted = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-13",
    fetchImpl: (async (input, config) => {
      const slug = thirteenth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = slug === thirteenth[0] ? "learn.substituted" : microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(thirteenthSubstituted.response.count, 21);
  assert.equal(thirteenthSubstituted.response.results[0].reason, "unsupported_source_yaml");

  assert.equal(fourteenth.length, 22);
  assert.ok(fourteenth.every((slug) => !!microsoftExpectedUid(slug)));
  const fourteenthObservations = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-14",
    fetchImpl: (async (input, config) => {
      assert.equal(config?.redirect, "manual");
      const slug = fourteenth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(fourteenthObservations.response.count, 22);
  assert.equal(fourteenthObservations.attempts, 44);
  assert.deepEqual(fourteenthObservations.response.results.map((r) => r.slug), fourteenth);
  for (const limit of [20, 21]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit, batch: "batch-14", fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  for (const invalid of [fourteenth.slice(1), [thirteenth[0], ...fourteenth.slice(1)], [fourteenth[1], ...fourteenth.slice(1)]]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit: 22, batch: "batch-14", acceptedSlugs: invalid, fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  const fourteenthSubstituted = await fetchMicrosoftLearnPaths({
    limit: 22, batch: "batch-14",
    fetchImpl: (async (input, config) => {
      const slug = fourteenth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = slug === fourteenth[0] ? "learn.substituted" : microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(fourteenthSubstituted.response.count, 21);
  assert.equal(fourteenthSubstituted.response.results[0].reason, "unsupported_source_yaml");

  const at = "2026-12-03T10:00:00Z";
  const asOf = "2026-12-03";
  const makeFixture = (paths: typeof canary, batchId: string) => {
    const input = buildMicrosoftLearnCandidateInput(paths.map((slug) => ({
      slug, directAvailable: true, sourceRecordDigest: "a".repeat(64),
      parsed: { uid: microsoftExpectedUid(slug) ?? "learn.fixture." + slug, title: "Fixture: " + slug, level: "beginner" }
    })), { asOf, receivedAt: at, batchId });
    const reviewed = applyMachinePublicationPolicy(ingestCandidateInput(input), {
      asOf, decidedAt: at, policy: MICROSOFT_POLICY
    });
    return { catalog: input.candidates.map((c) => c.course), metadata: reviewed.candidates.map((c) => ({
      ...c.sourceMetadata, fieldEvidence: c.fieldEvidence, machineDecision: c.machineDecision,
      ingestion: {
        batchId: reviewed.batchId, platform: c.platform, provider: c.provider,
        sourceIdentity: c.sourceIdentity, discoveredAt: c.discoveredAt,
        observedAt: c.observedAt, availability: c.availability
      }
    })) };
  };
  const existing = makeFixture([...canary, ...second], "fixture-existing-batches");
  const newest = makeFixture(third, "fixture-batch-3");
  const fourthFixture = makeFixture(fourth, "fixture-batch-4");
  const catalog = [...existing.catalog, ...newest.catalog, ...fourthFixture.catalog];
  const metadata = [...existing.metadata, ...newest.metadata, ...fourthFixture.metadata];
  const firstSet = selectAcceptedMicrosoftRecords(catalog, metadata);
  const secondSet = selectAcceptedMicrosoftRecords(catalog, metadata, "batch-2");
  const thirdSet = selectAcceptedMicrosoftRecords(catalog, metadata, "batch-3");
  assert.deepEqual(firstSet.map((r) => r.slug).sort(), [...canary].sort());
  assert.deepEqual(secondSet.map((r) => r.slug).sort(), [...second].sort());
  assert.deepEqual(thirdSet.map((r) => r.slug).sort(), [...third].sort());
  const thirdObservations = await fetchMicrosoftLearnPaths({
    limit: 20, batch: "batch-3",
    fetchImpl: (async (input, config) => {
      assert.equal(config?.redirect, "manual");
      const slug = third.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(thirdObservations.response.count, 20);
  assert.equal(thirdObservations.attempts, 40);
  assert.deepEqual(thirdObservations.response.results.map((r) => r.slug), third);
  await assert.rejects(() => fetchMicrosoftLearnPaths({
    limit: 20, batch: "batch-3", acceptedSlugs: third.slice(1), fetchImpl: disallowFetch
  }), /Invalid bounded/);
  await assert.rejects(() => fetchMicrosoftLearnPaths({
    limit: 20, batch: "batch-3", acceptedSlugs: [second[0], ...third.slice(1)], fetchImpl: disallowFetch
  }), /Invalid bounded/);
  await assert.rejects(() => fetchMicrosoftLearnPaths({
    limit: 20, batch: "batch-3", acceptedSlugs: [third[1], ...third.slice(1)], fetchImpl: disallowFetch
  }), /Invalid bounded/);
  const thirdMember = thirdSet[0];
  const thirdBlockedMetadata = metadata.map((row) => row.courseId === thirdMember.courseId
    ? {...row, publicationStatus: "source_blocked"} : row);
  await assert.rejects(() => refreshAcceptedMicrosoftRecords({
    rawCatalog: catalog, rawMetadata: thirdBlockedMetadata, batch: "batch-3", fetchImpl: disallowFetch
  }), /requires the exact published snapshot/);
  assert.deepEqual(selectAcceptedMicrosoftRecords(catalog, thirdBlockedMetadata, "batch-2"), secondSet);
  const priorSecond = classifyMicrosoftRefresh({
    accepted: secondSet, observations: [], revision: MICROSOFT_REVISION,
    now: new Date("2026-12-03T10:00:00Z")
  });
  assert.throws(() => classifyMicrosoftRefresh({
    accepted: thirdSet, observations: [], revision: MICROSOFT_REVISION,
    now: new Date("2026-12-04T10:00:00Z"), previous: priorSecond
  }), /different accepted set/);
  const fourthSet = selectAcceptedMicrosoftRecords(catalog, metadata, "batch-4");
  assert.deepEqual(fourthSet.map((r) => r.slug).sort(), [...fourth].sort());
  const fourthObservations = await fetchMicrosoftLearnPaths({
    limit: 20, batch: "batch-4",
    fetchImpl: (async (input, config) => {
      assert.equal(config?.redirect, "manual");
      const slug = fourth.find((s) => String(input).includes("/" + s + "/"))!;
      assert.ok(slug);
      if (config?.method === "HEAD") return new Response(null, {status: 200});
      const uid = microsoftExpectedUid(slug)!;
      return new Response("### YamlMime:LearningPath\nuid: " + uid + "\ntitle: Fixture\nlevels:\n- beginner");
    }) as typeof fetch
  });
  assert.equal(fourthObservations.response.count, 20);
  assert.equal(fourthObservations.attempts, 40);
  assert.deepEqual(fourthObservations.response.results.map((r) => r.slug), fourth);
  await assert.rejects(() => fetchMicrosoftLearnPaths({
    limit: 19, batch: "batch-4", fetchImpl: disallowFetch
  }), /Invalid pilot limit/);
  for (const invalid of [fourth.slice(1), [third[0], ...fourth.slice(1)], [fourth[1], ...fourth.slice(1)]]) {
    await assert.rejects(() => fetchMicrosoftLearnPaths({
      limit: 20, batch: "batch-4", acceptedSlugs: invalid, fetchImpl: disallowFetch
    }), /Invalid bounded/);
  }
  const fourthMember = fourthSet[0];
  const fourthBlockedMetadata = metadata.map((row) => row.courseId === fourthMember.courseId
    ? {...row, publicationStatus: "source_blocked"} : row);
  await assert.rejects(() => refreshAcceptedMicrosoftRecords({
    rawCatalog: catalog, rawMetadata: fourthBlockedMetadata, batch: "batch-4", fetchImpl: disallowFetch
  }), /requires the exact published snapshot/);
  const fourthMissingMetadata = metadata.filter((row) => row.courseId !== fourthMember.courseId);
  await assert.rejects(() => refreshAcceptedMicrosoftRecords({
    rawCatalog: catalog, rawMetadata: fourthMissingMetadata, batch: "batch-4", fetchImpl: disallowFetch
  }), /requires the exact published snapshot/);
  assert.deepEqual(selectAcceptedMicrosoftRecords(catalog, fourthBlockedMetadata, "batch-3"), thirdSet);
  const member = secondSet[0];
  const missingCatalog = catalog.filter((c) => c.id !== member.courseId);
  const missingMetadata = metadata.filter((m) => m.courseId !== member.courseId);
  const blockedMetadata = metadata.map((m) => m.courseId === member.courseId
    ? { ...m, publicationStatus: "source_blocked" }
    : m);
  assert.throws(() => selectAcceptedMicrosoftRecords(missingCatalog, missingMetadata, "batch-2"),
    /requires the exact published snapshot/);
  assert.throws(() => selectAcceptedMicrosoftRecords(catalog, blockedMetadata, "batch-2"),
    /requires the exact published snapshot/);
  await assert.rejects(() => refreshAcceptedMicrosoftRecords({
    rawCatalog: missingCatalog, rawMetadata: missingMetadata, batch: "batch-2", fetchImpl: disallowFetch
  }), /requires the exact published snapshot/);
  await assert.rejects(() => refreshAcceptedMicrosoftRecords({
    rawCatalog: catalog, rawMetadata: blockedMetadata, batch: "batch-2", fetchImpl: disallowFetch
  }), /requires the exact published snapshot/);
  assert.deepEqual(selectAcceptedMicrosoftRecords(catalog, blockedMetadata), firstSet);
  const unmapped = JSON.parse(JSON.stringify(catalog).replaceAll("/" + second[0] + "/", "/unknown-scope/"));
  assert.throws(() => selectAcceptedMicrosoftRecords(unmapped, metadata), /lacks matching reviewed provenance/);
  const wrongIdentity = JSON.parse(JSON.stringify(metadata).replaceAll(microsoftExpectedUid(second[0])!, "learn.substituted"));
  assert.throws(() => selectAcceptedMicrosoftRecords(catalog, wrongIdentity), /lacks matching reviewed provenance/);
  const receipt = classifyMicrosoftRefresh({
    accepted: firstSet, observations: [], revision: MICROSOFT_REVISION, now: new Date("2026-12-03T10:00:00Z")
  });
  const candidate = secondSet[0];
  assert.throws(() => classifyMicrosoftRefresh({
    accepted: secondSet,
    observations: [{
      slug: candidate.slug, parsed: null, directAvailable: false, canonicalStatus: 404,
      sourceRecordDigest: "a".repeat(64), retired: {uid: candidate.uid, day: "2026-12-02"}
    }],
    revision: MICROSOFT_REVISION, now: new Date("2026-12-04T10:00:00Z"), previous: receipt
  }), /different accepted set/);
};

const testMicrosoftAcceptedRefresh = async () => {
  const accepted = [{
    courseId: "ms-known", uid: "learn.fixture", slug: "ai-fluency" as const,
    title: "Test", level: "beginner",
    url: "https://learn.microsoft.com/en-us/training/paths/ai-fluency/"
  }];
  const active = {
    slug: "ai-fluency" as const, sourceRecordDigest: "a".repeat(64), canonicalStatus: 200,
    directAvailable: true, parsed: { uid: "learn.fixture", title: "Test", level: "beginner" as const }
  };
  const day1 = new Date("2026-12-03T10:00:00Z");
  const day2 = new Date("2026-12-04T10:00:00Z");
  const observe = (
    observation: typeof active | Parameters<typeof classifyMicrosoftRefresh>[0]["observations"][number],
    now = day1, previous?: unknown, observationStart = now
  ) => classifyMicrosoftRefresh({
    accepted, observations: [observation],
    revision: MICROSOFT_REVISION, now, previous, observationStart
  });
  assert.equal(observe(active).readyForCanaryReview, true);
  const updated = observe({ ...active, parsed: { ...active.parsed, title: "New title" } });
  assert.equal(updated.records[0].status, "changed");
  assert.deepEqual(updated.records[0].changes, [{field: "title", previous: "Test", observed: "New title"}]);
  assert.equal(updated.readyForCanaryReview, false);
  assert.equal(observe({ ...active, parsed: { ...active.parsed, uid: "learn.unrelated" } }).records[0].status, "unverified");
  const absence = { ...active, parsed: null, directAvailable: false, canonicalStatus: 404 };
  const absentDay1 = observe(absence);
  assert.equal(observe(absence, day2, absentDay1).records[0].status, "unverified");

  const yaml = [
    "### YamlMime:LearningPath", "uid: learn.fixture", "metadata:", "  gs-retired.data: 2026-12-02",
    "title: Test", "levels:", "- beginner", "hidden: true"
  ].join("\n");
  const probe = async (input: string, code: number) => {
    const run = await fetchMicrosoftLearnPaths({
      limit: 25, acceptedSlugs: ["ai-fluency"], revision: MICROSOFT_REVISION,
      fetchImpl: (async (_url, init) => init?.method === "HEAD"
        ? new Response(null, { status: code })
        : new Response(input)) as typeof fetch
    });
    return run.response.results[0];
  };
  const retired = await probe(yaml, 410);
  assert.deepEqual(retired.retired, { uid: "learn.fixture", day: "2026-12-02" });
  assert.equal((await probe(yaml.replace("metadata:", "something-else:"), 410)).retired, undefined);
  assert.equal((await probe(yaml.replace("2026-12-02", "2026-02-31"), 410)).retired, undefined);
  assert.equal((await probe(yaml.replace("  gs-retired.data: 2026-12-02", "  gs-retired.data: null"), 410)).retired, undefined);
  assert.equal(observe(await probe(yaml, 302)).records[0].status, "unverified");
  assert.equal(observe(await probe(yaml, 200)).records[0].status, "unverified");
  assert.equal(observe(await probe(yaml, 503)).records[0].status, "unverified");
  const beforeMidnight = new Date("2026-12-03T23:59:50Z");
  const afterMidnight = new Date("2026-12-04T00:00:10Z");
  assert.throws(() => observe(retired, afterMidnight, undefined, beforeMidnight), /crossed a UTC date boundary/);
  assert.throws(() => observe(retired, day1, undefined, new Date("2026-12-03T10:01:00Z")), /clock reversed/);
  const restarted = observe(retired, day2, undefined, afterMidnight);
  assert.equal(restarted.observationStartedAt, afterMidnight.toISOString());
  assert.equal(restarted.observedAt, day2.toISOString());
  assert.equal(restarted.records[0].status, "retirement_pending");
  assert.equal(observe(retired, new Date("2026-12-04T10:05:00Z"), restarted).records[0].status, "retirement_pending");

  const one = observe(retired);
  assert.throws(() => observe(retired, day2, {
    ...one, observationStartedAt: "2026-12-02T23:59:50.000Z"
  }), /Ambiguous previous/);
  assert.throws(() => observe(retired, day2, { ...one, version: "microsoft-accepted-refresh/1" }));
  assert.equal(one.records[0].status, "retirement_pending");
  assert.equal(observe(retired, new Date("2026-12-03T20:00:00Z"), one).records[0].status, "retirement_pending");
  assert.equal(observe(retired, day2, one).records[0].status, "withdrawal_verified");
  assert.equal(observe(retired, new Date("2026-12-05T11:00:00Z"), one).records[0].status, "retirement_pending");
  assert.equal(observe(retired, day2, observe(absence)).records[0].status, "retirement_pending");
  assert.equal(observe(retired, day2, one).productionWrites, false);

  let asked = 0;
  await assert.rejects(() => resolveLicensedMicrosoftRevision((async () => {
    asked++;
    return asked === 1
      ? Response.json({ ref: "refs/heads/main", object: {type:"commit", sha: MICROSOFT_REVISION} })
      : new Response("A different license");
  }) as typeof fetch), /notices changed/);
  assert.equal(asked, 2);
};

const testMicrosoftExactBatchCliPause = (root: string, batchId: "batch-3" | "batch-4" | "batch-5" | "batch-6" | "batch-7" | "batch-8" | "batch-9" | "batch-10" | "batch-11" | "batch-12" | "batch-13" | "batch-14") => {
  prepareCliFixture(root);
  const before = protectedBytes(root);
  const batch = microsoftBatchPaths(batchId);
  const bySlug = Object.fromEntries(batch.map((slug) => [slug, microsoftExpectedUid(slug)]));
  const preload = join(root, "mock-microsoft-partial.mjs");
  writeFileSync(preload, [
    "const uids = " + JSON.stringify(bySlug) + ";",
    "const unavailable = " + JSON.stringify(batch[0]) + ";",
    "const source = " + JSON.stringify("https://raw.githubusercontent.com/MicrosoftDocs/learn/" + MICROSOFT_REVISION + "/learn-pr/paths/") + ";",
    "const canonical = 'https://learn.microsoft.com/en-us/training/paths/';",
    "globalThis.fetch = async (input, init) => {",
    "  const url = String(input);",
    "  for (const [slug, uid] of Object.entries(uids)) {",
    "    if (init?.method === 'HEAD' && init.redirect === 'manual' && url === canonical + slug + '/') {",
    "      return new Response(null, {status: slug === unavailable ? 404 : 200});",
    "    }",
    "    if (init?.method === 'GET' && init.redirect === 'manual' && url === source + slug + '/index.yml') {",
    "      return new Response('### YamlMime:LearningPath\\nuid: ' + uid + '\\ntitle: Test ' + slug + '\\nlevels:\\n- beginner');",
    "    }",
    "  }",
    "  console.error('Unexpected Microsoft fixture request: ' + url);",
    "  process.exit(91);",
    "};"
  ].join("\n"));
  const run = runCli(root, [
    "--source", "microsoft-learn-github", "--microsoft-batch", batchId, "--live", "--limit", String(batch.length)
  ], { SKILLMVP_MS_LEARN_GITHUB_PILOT_AUTHORIZED: "1" }, preload);
  assert.equal(run.status, 0, run.stderr);
  const report = JSON.parse(run.stdout);
  assert.equal(report.sourcePaused, true);
  assert.equal(report.reason, "below_microsoft_pilot_minimum");
  assert.equal(report.discovered, batch.length);
  assert.equal(report.observedTotal, batch.length - 1);
  assert.equal(report.published, 0);
  assert.equal(report.productionTargetsChanged, false);
  const isolated = join(root, "data", "staging", "issue-135-microsoft-learn-" + batchId);
  assert.equal(readJson<{promoted: number}>(join(isolated, "runs", report.runId, "promotion-receipt.json")).promoted, 0);
  assert.equal(existsSync(join(isolated, "source-state.json")), false);
  assert.deepEqual(readFileSync(join(isolated, "accepted", "courses.json")), before.catalog);
  assert.deepEqual(readFileSync(join(isolated, "accepted", "course-source-metadata.json")), before.metadata);
  assertProtectedBytesEqual(before, protectedBytes(root));
};

// Synthetic, offline tests of the exact writer validation boundary (no provider requests).
const testCloudSnapshotValidator = (root: string) => {
  const relativeWorkspace = "data/staging/cloud-review.Test1234";
  const workspace = join(root, relativeWorkspace);
  const production = join(root, "data", "normalized");
  mkdirSync(production, { recursive: true });
  mkdirSync(join(workspace, "exports"), { recursive: true });
  mkdirSync(join(workspace, "accepted"), { recursive: true });
  const put = (path: string, value: unknown) => writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
  const baseCourse = { id: "base", url: "https://example.org/course", platform: "Example" };
  const baseRow = { courseId: baseCourse.id, sourceUrl: baseCourse.url, publicationStatus: "published",
    ingestion: { sourceIdentity: { sourceId: "example", providerCourseId: "base" } } };
  const prepare = (batch: "batch-6" | "batch-8" | "batch-9" | "batch-14", present: number) => {
    const records = microsoftBatchPaths(batch).map((slug, index) => ({
      id: batch + "-" + index, url: microsoftCanonicalCourseUrl(slug), platform: "Microsoft Learn"
    }));
    const rows = microsoftBatchPaths(batch).map((slug, index) => ({
      courseId: records[index].id, sourceUrl: records[index].url, publicationStatus: "published",
      sourceRevision: MICROSOFT_REVISION, sourceRecordDigest: "a".repeat(64),
      machineDecision: { actor: MICROSOFT_POLICY.actor, policyId: MICROSOFT_POLICY.policyId,
        policyVersion: MICROSOFT_POLICY.policyVersion, candidateDigest: "b".repeat(64), outcome: "publish" },
      ingestion: { sourceIdentity: { sourceId: MICROSOFT_SOURCE_ID, providerCourseId: microsoftExpectedUid(slug) } }
    }));
    const originalCourses = [baseCourse, ...records.slice(0, present)];
    const originalRows = [baseRow, ...rows.slice(0, present)];
    put(join(production, "courses.json"), originalCourses);
    put(join(production, "course-source-metadata.json"), originalRows);
    put(join(root, "data", "decision-grade-manifest.json"), {});
    const checksum = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
    const report = {
      sourceId: MICROSOFT_SOURCE_ID, sourceRevision: MICROSOFT_REVISION, microsoftBatch: batch,
      sourceMode: "live", asOf: new Date().toISOString().slice(0, 10), sourcePaused: false,
      isolatedPublished: records.length, normalized: records.length, discovered: records.length, valid: records.length,
      quarantined: 0, confirmedWithdrawals: 0, productionTargetsChanged: false,
      decisionGradeManifestChanged: false, seoOutputsChanged: false, isolatedUpdated: 0,
      isolatedInserted: records.length - present, isolatedRefreshed: present, isolatedUnchanged: 0,
      productionDigests: {
        catalog: checksum(join(production, "courses.json")),
        metadata: checksum(join(production, "course-source-metadata.json")),
        manifest: checksum(join(root, "data", "decision-grade-manifest.json"))
      }
    };
    const acceptedCourses = [...originalCourses, ...records.slice(present)];
    const acceptedRows = [...originalRows, ...rows.slice(present)];
    const reportPath = join(workspace, "exports", "report.json");
    const catalogPath = join(workspace, "accepted", "courses.json");
    const metadataPath = join(workspace, "accepted", "course-source-metadata.json");
    put(reportPath, report);
    put(catalogPath, acceptedCourses);
    put(metadataPath, acceptedRows);
    return {report, acceptedCourses, acceptedRows, reportPath, catalogPath, metadataPath};
  };
  const run = (batch: string, path = relativeWorkspace, mode = batch === "batch-14" ? "registered-first" : undefined) => spawnSync(
    process.execPath, ["--import", resolve("node_modules/tsx/dist/loader.mjs"),
      resolve("scripts/validate-cloud-microsoft-snapshot.ts"), path, batch, ...(mode ? [mode] : [])], { cwd: root, encoding: "utf8" }
  );
  const reject = (batch = "batch-8", path = relativeWorkspace) => {
    const result = run(batch, path);
    assert.notEqual(result.status, 0, result.stdout);
    assert.equal(result.stdout.trim(), "");
  };
  prepare("batch-6", 20);
  assert.equal(run("batch-6").stdout.trim(), "already-present");
  prepare("batch-6", 0);
  reject("batch-6");
  prepare("batch-8", 22);
  assert.equal(run("batch-8").stdout.trim(), "already-present");
  prepare("batch-8", 1);
  reject();
  let fixture = prepare("batch-8", 0);
  let result = run("batch-8");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), "append-only");
  reject("batch-7");
  reject("batch-8", "data/staging/other");
  for (const change of [{ isolatedInserted: 21 }, { quarantined: 1 }, { confirmedWithdrawals: 1 },
    { isolatedUpdated: 1 }, { isolatedRefreshed: 1 }, { sourcePaused: true }, { microsoftBatch: "batch-6" },
    { sourceMode: "snapshot" }, { productionDigests: {} }, { decisionGradeManifestChanged: true }]) {
    fixture = prepare("batch-8", 0);
    put(fixture.reportPath, { ...fixture.report, ...change });
    reject();
  }
  fixture = prepare("batch-8", 0);
  put(fixture.catalogPath, [{ ...fixture.acceptedCourses[0], platform: "Changed" }, ...fixture.acceptedCourses.slice(1)]);
  reject();
  fixture = prepare("batch-8", 0);
  put(fixture.catalogPath, [...fixture.acceptedCourses.slice(0, -1), fixture.acceptedCourses[1]]);
  reject();
  fixture = prepare("batch-8", 0);
  put(fixture.metadataPath, [...fixture.acceptedRows.slice(0, -1), { ...fixture.acceptedRows.at(-1),
    ingestion: fixture.acceptedRows[1].ingestion }]);
  reject();
  fixture = prepare("batch-8", 0);
  put(fixture.metadataPath, [...fixture.acceptedRows.slice(0, -1), { ...fixture.acceptedRows.at(-1),
    sourceRecordDigest: "not-a-digest" }]);
  reject();
  fixture = prepare("batch-8", 0);
  put(fixture.catalogPath, [...fixture.acceptedCourses.slice(0, -1), { ...fixture.acceptedCourses.at(-1),
    url: fixture.acceptedCourses[1].url }]);
  reject();
  prepare("batch-9", 22);
  assert.equal(run("batch-9").stdout.trim(), "already-present");
  prepare("batch-9", 1);
  reject("batch-9");
  fixture = prepare("batch-9", 0);
  result = run("batch-9");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), "append-only");
  for (const change of [{ sourcePaused: true }, { discovered: 18 }, { valid: 18 }, { isolatedInserted: 18 }, { normalized: 18 }, { isolatedPublished: 18 }, { quarantined: 4 }, { confirmedWithdrawals: 1 }]) {
    fixture = prepare("batch-9", 0);
    put(fixture.reportPath, { ...fixture.report, ...change });
    reject("batch-9");
  }
  // B14 is the only registered App-writer command currently admitted.
  prepare("batch-14", 22);
  assert.equal(run("batch-14").stdout.trim(), "already-present");
  prepare("batch-14", 1);
  reject("batch-14");
  fixture = prepare("batch-14", 0);
  result = run("batch-14");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), "append-only");
  const replayPath = join(workspace, "exports", "replay.json");
  put(replayPath, {...fixture.report, isolatedInserted:0, isolatedRefreshed:22});
  assert.equal(run("batch-14", relativeWorkspace, "registered-replay").stdout.trim(), "replay-unchanged");
  put(replayPath, {...fixture.report, isolatedInserted:1, isolatedRefreshed:21});
  assert.notEqual(run("batch-14", relativeWorkspace, "registered-replay").status, 0);
  for (const change of [{sourcePaused:true},{discovered:21},{valid:21},{isolatedInserted:21},
    {normalized:21},{isolatedPublished:21},{quarantined:1},{confirmedWithdrawals:1},
    {productionDigests:{}},{asOf:"2020-01-01"}]) {
    fixture = prepare("batch-14",0);
    put(fixture.reportPath,{...fixture.report,...change});
    reject("batch-14");
  }
  fixture = prepare("batch-14",0);
  put(fixture.metadataPath,[...fixture.acceptedRows.slice(0,-1),
    {...fixture.acceptedRows.at(-1),ingestion:fixture.acceptedRows[1].ingestion}]);
  reject("batch-14");
  fixture = prepare("batch-14",0);
  const eventPath = join(root,"event.json");
  const event = {action:"created",repository:{id:1140024159,full_name:"diegosalazaru/SkillMVP",default_branch:"main"},
    issue:{number:135,id:5525909266,state:"open"},sender:{type:"User",id:67016611},
    comment:{body:"skillmvp:write-registered-microsoft-batch14",user:{type:"User",id:67016611}}};
  const env = {...process.env,GITHUB_EVENT_PATH:eventPath,GITHUB_EVENT_NAME:"issue_comment",
    GITHUB_REPOSITORY:"diegosalazaru/SkillMVP",GITHUB_REPOSITORY_ID:"1140024159",
    GITHUB_REF:"refs/heads/main",GITHUB_ACTOR_ID:"67016611",GITHUB_ACTOR:"connector",
    GITHUB_TRIGGERING_ACTOR:"connector",GITHUB_RUN_ATTEMPT:"1",GITHUB_RUN_ID:"123",
    GITHUB_SHA:"a".repeat(40)};
  const select = (payload: unknown, extraEnv = env) => {
    put(eventPath,payload);
    return spawnSync(process.execPath,[resolve("scripts/select-registered-microsoft-writer.mjs")],
      {cwd:root,env:extraEnv,encoding:"utf8"});
  };
  assert.equal(select(event).stdout.trim(),"batch-14");
  for (const body of ["skillmvp:write-registered-microsoft-batch14 ","SKILLMVP:write-registered-microsoft-batch14",
    "skillmvp:write-registered-microsoft-batch15","skillmvp:stage-microsoft-batch9","batch-14; echo injected","batch-14"]) {
    assert.notEqual(select({...event,comment:{...event.comment,body}}).status,0);
  }
  for(const payload of [{...event,action:"edited"},{...event,sender:{...event.sender,id:99}},
    {...event,comment:{...event.comment,user:{type:"Bot",id:67016611}}},
    {...event,issue:{...event.issue,state:"closed"}},{...event,issue:{...event.issue,pull_request:{}}},
    {...event,repository:{...event.repository,id:1}}]) assert.notEqual(select(payload).status,0);
  for(const extra of [{GITHUB_RUN_ATTEMPT:"2"},{GITHUB_REF:"refs/heads/another"},
    {GITHUB_TRIGGERING_ACTOR:"other"},{GITHUB_ACTOR_ID:"99"},{GITHUB_SHA:"invalid"}]) {
    assert.notEqual(select(event,{...env,...extra}).status,0);
  }
  const runner = join(root,"runner");
  const snapshot = join(runner,"review-snapshot");
  mkdirSync(snapshot,{recursive:true});
  copyFileSync(fixture.catalogPath,join(snapshot,"courses.json"));
  copyFileSync(fixture.metadataPath,join(snapshot,"course-source-metadata.json"));
  const snapshotEnv = {...env,RUNNER_TEMP:runner,EXPECTED_COHORT:"batch-14"};
  const digest = (mode:string,extraEnv=snapshotEnv) => spawnSync(process.execPath,
    [resolve("scripts/registered-microsoft-writer-snapshot.mjs"),mode],
    {cwd:root,env:extraEnv,encoding:"utf8"});
  const bound = digest("digest");
  assert.equal(bound.status,0,bound.stderr);
  const expectedDigest = bound.stdout.trim();
  assert.match(expectedDigest,/^[a-f0-9]{64}$/);
  const verifyEnv = {...snapshotEnv,EXPECTED_DIGEST:expectedDigest};
  assert.equal(digest("verify",verifyEnv).status,0);
  assert.notEqual(digest("verify",{...verifyEnv,GITHUB_SHA:"b".repeat(40)}).status,0);
  assert.notEqual(digest("verify",{...verifyEnv,GITHUB_RUN_ID:"456"}).status,0);
  assert.notEqual(digest("verify",{...verifyEnv,EXPECTED_COHORT:"batch-15"}).status,0);
  put(join(snapshot,"courses.json"),[...fixture.acceptedCourses.slice(0,-1),
    {...fixture.acceptedCourses.at(-1),platform:"Changed"}]);
  assert.notEqual(digest("verify",verifyEnv).status,0);
  copyFileSync(fixture.catalogPath,join(snapshot,"courses.json"));
  put(join(snapshot,"extra.json"),{});
  assert.notEqual(digest("verify",verifyEnv).status,0);
  unlinkSync(join(snapshot,"extra.json"));
  unlinkSync(join(snapshot,"course-source-metadata.json"));
  assert.notEqual(digest("verify",verifyEnv).status,0);
  linkSync(fixture.metadataPath,join(snapshot,"course-source-metadata.json"));
  assert.notEqual(digest("verify",verifyEnv).status,0);
  unlinkSync(join(snapshot,"course-source-metadata.json"));
  copyFileSync(fixture.metadataPath,join(snapshot,"course-source-metadata.json"));
  assert.equal(digest("verify",verifyEnv).status,0);
  console.log("[check:authorized-ingestion] B14 exact cohort, replay, command and digest boundary PASS");
  console.log("[check:authorized-ingestion] exact cloud writer cohorts and rejection cases PASS");
};

const testRegisteredAggregate = (root: string) => {
  const put = (path: string, value: unknown) => writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
  const production = join(root, "data", "normalized");
  const catalog = join(production, "courses.json");
  const metadata = join(production, "course-source-metadata.json");
  const manifest = join(root, "data", "decision-grade-manifest.json");
  const runner = join(root, "runner");
  const artifact = join(runner, "registered-aggregate");
  mkdirSync(production, {recursive: true});
  mkdirSync(runner, {recursive: true});
  const baseCourse = {id:"base", url:"https://example.org/course", platform:"Example"};
  const baseRow = {courseId:"base", sourceUrl:baseCourse.url, publicationStatus:"published",
    ingestion:{sourceIdentity:{sourceId:"example", providerCourseId:"base"}}};
  put(catalog, [baseCourse]); put(metadata, [baseRow]); put(manifest, {});
  const protectedBefore = [catalog, metadata, manifest].map(path => readFileSync(path));
  const digest = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
  const digests = {catalog:digest(catalog), metadata:digest(metadata), manifest:digest(manifest)};
  const base = "d".repeat(40);
  const run = "123";
  const cohortNames = ["batch-12", "batch-13"] as const;
  const relative = ["data/staging/cloud-registered.Test0012","data/staging/cloud-registered.Test0013"];
  const env = {...process.env, RUNNER_TEMP:runner, GITHUB_SHA:base, GITHUB_RUN_ID:run, GITHUB_RUN_ATTEMPT:"1"};
  const prepare = () => {
    rmSync(artifact, {recursive:true, force:true});
    mkdirSync(artifact);
    return cohortNames.map((cohort,i) => {
      const w = join(root, relative[i]);
      const first = join(w,"exports","first");
      const accepted = join(w,"accepted");
      mkdirSync(first,{recursive:true});
      mkdirSync(accepted,{recursive:true});
      const records = microsoftBatchPaths(cohort).map((slug, index) => ({
        id:cohort+"-"+index, url:microsoftCanonicalCourseUrl(slug), platform:"Microsoft Learn"
      }));
      const rows = microsoftBatchPaths(cohort).map((slug,index) => ({
        courseId:records[index].id, sourceUrl:records[index].url, publicationStatus:"published",
        sourceRevision:MICROSOFT_REVISION, sourceRecordDigest:"a".repeat(64),
        machineDecision:{actor:MICROSOFT_POLICY.actor, policyId:MICROSOFT_POLICY.policyId,
          policyVersion:MICROSOFT_POLICY.policyVersion, candidateDigest:"b".repeat(64), outcome:"publish"},
        ingestion:{sourceIdentity:{sourceId:MICROSOFT_SOURCE_ID, providerCourseId:microsoftExpectedUid(slug)}}
      }));
      const report = {sourceId:MICROSOFT_SOURCE_ID, sourceRevision:MICROSOFT_REVISION, microsoftBatch:cohort,
        sourceMode:"live", asOf:new Date().toISOString().slice(0,10), sourcePaused:false,
        discovered:22, valid:22, normalized:22, isolatedPublished:22, quarantined:0,
        confirmedWithdrawals:0, isolatedUpdated:0, isolatedUnchanged:0, productionTargetsChanged:false,
        decisionGradeManifestChanged:false, seoOutputsChanged:false, productionDigests:digests};
      const firstReport = join(w,"exports","report.json");
      const replayReport = join(w,"exports","replay.json");
      const context = join(w,"exports","context.json");
      put(firstReport,{...report,runId:cohort+"-first",isolatedInserted:22,isolatedRefreshed:0});
      put(replayReport,{...report,runId:cohort+"-replay",isolatedInserted:0,isolatedRefreshed:22});
      put(context,{base,run,cohort});
      for (const dir of [first,accepted]) {
        put(join(dir,"courses.json"),[baseCourse,...records]);
        put(join(dir,"course-source-metadata.json"),[baseRow,...rows]);
      }
      return {first,accepted,context,firstReport,replayReport,records,rows,report};
    });
  };
  const exec = (script: string, args: string[], extraEnv = env) => spawnSync(process.execPath,
    ["--import",resolve("node_modules/tsx/dist/loader.mjs"),resolve("scripts",script),...args],
    {cwd:root,env:extraEnv,encoding:"utf8"});
  const validate = (i:number, mode?:string) => exec("validate-cloud-microsoft-snapshot.ts",
    [relative[i],cohortNames[i],...(mode?[mode]:[])]);
  const combine = (args=relative, extraEnv=env) => exec("combine-registered-microsoft-snapshots.ts",args,extraEnv);
  const assertProtected = () => assert.deepEqual([catalog,metadata,manifest].map(path => readFileSync(path)),protectedBefore);
  let fixtures = prepare();
  for (const i of [0,1]) {
    const first = validate(i,"registered-first");
    assert.equal(first.status,0,first.stderr);
    assert.equal(first.stdout.trim(),"append-only");
    const replay = validate(i,"registered-replay");
    assert.equal(replay.status,0,replay.stderr);
    assert.equal(replay.stdout.trim(),"replay-unchanged");
    assert.notEqual(validate(i).status,0);
  }
  const combined = combine();
  assert.equal(combined.status,0,combined.stderr);
  assert.equal(JSON.parse(combined.stdout).count,44);
  assert.equal(readJson<unknown[]>(join(artifact,"courses.json")).length,45);
  assert.equal(readJson<unknown[]>(join(artifact,"course-source-metadata.json")).length,45);
  assert.deepEqual(readdirSync(artifact).sort(),["course-source-metadata.json","courses.json"]);
  assertProtected();
  // A replay can legitimately classify identical evidence as unchanged.
  for (const [refreshed, unchanged] of [[0,22],[10,12]]) {
    fixtures=prepare();
    for (const i of [0,1]) {
      put(fixtures[i].replayReport,{...fixtures[i].report,runId:cohortNames[i]+"-replay",
        isolatedInserted:0,isolatedRefreshed:refreshed,isolatedUnchanged:unchanged});
      const replay=validate(i,"registered-replay");
      assert.equal(replay.status,0,replay.stderr);
      assert.equal(replay.stdout.trim(),"replay-unchanged");
    }
    const result=combine();
    assert.equal(result.status,0,result.stderr);
    assert.equal(JSON.parse(result.stdout).count,44);
    assertProtected();
  }
  const reject = (args=relative, extraEnv=env) => {
    const bad=combine(args,extraEnv);
    assert.notEqual(bad.status,0,bad.stdout);
    assert.deepEqual(readdirSync(artifact),[]);
    assertProtected();
  };
  fixtures=prepare(); reject([relative[0],relative[0]]);
  fixtures=prepare(); reject([relative[0]]);
  fixtures=prepare(); reject(relative,{...env,GITHUB_SHA:"e".repeat(40)});
  fixtures=prepare(); unlinkSync(fixtures[1].firstReport); reject();
  fixtures=prepare(); put(fixtures[1].replayReport,{...fixtures[1].report,runId:"batch-13-replay",isolatedInserted:1,isolatedRefreshed:21}); reject();
  for (const [refreshed, unchanged] of [[10,11],[23,-1],[10.5,11.5]]) {
    fixtures=prepare();
    put(fixtures[1].replayReport,{...fixtures[1].report,runId:"batch-13-replay",isolatedInserted:0,
      isolatedRefreshed:refreshed,isolatedUnchanged:unchanged});
    assert.notEqual(validate(1,"registered-replay").status,0);
    reject();
  }
  fixtures=prepare(); put(fixtures[1].context,{base,run:"999",cohort:"batch-13"}); reject();
  fixtures=prepare(); put(fixtures[1].firstReport,{...fixtures[1].report,runId:"batch-13-first",isolatedInserted:22,isolatedRefreshed:0,productionDigests:{}}); reject();
  fixtures=prepare();
  for (const dir of [fixtures[1].first,fixtures[1].accepted]) {
    put(join(dir,"courses.json"),[baseCourse,...fixtures[1].records.slice(1)]);
    put(join(dir,"course-source-metadata.json"),[baseRow,...fixtures[1].rows.slice(1)]);
  }
  assert.notEqual(validate(1,"registered-first").status,0); reject();
  fixtures=prepare();
  for (const dir of [fixtures[1].first,fixtures[1].accepted]) {
    put(join(dir,"courses.json"),[baseCourse,{...fixtures[1].records[0],id:fixtures[0].records[0].id},...fixtures[1].records.slice(1)]);
    put(join(dir,"course-source-metadata.json"),[baseRow,{...fixtures[1].rows[0],courseId:fixtures[0].rows[0].courseId},...fixtures[1].rows.slice(1)]);
  }
  reject();
  fixtures=prepare();
  put(join(fixtures[1].accepted,"course-source-metadata.json"),[baseRow,{...fixtures[1].rows[0],sourceRecordDigest:"c".repeat(64)},...fixtures[1].rows.slice(1)]);
  reject();
  fixtures=prepare();
  put(manifest,{changed:true});
  assert.notEqual(combine().status,0);
  assert.deepEqual(readdirSync(artifact),[]);
  assert.deepEqual([catalog,metadata].map(path=>readFileSync(path)),protectedBefore.slice(0,2));
  put(manifest,{});
  assertProtected();
  console.log("[check:authorized-ingestion] exact registered 22+22 aggregate, replay, stale base and duplicate/partial/protected rejection PASS");
};

const main = async () => {
  const ruleTest = spawnSync(process.execPath, [resolve("scripts/check-cloud-writer-rules.mjs"), "--self-test"], { encoding: "utf8" });
  assert.equal(ruleTest.status, 0, ruleTest.stderr);
  console.log(ruleTest.stdout.trim());
  testAcademySource();
  await testMicrosoftAcceptedRefresh();
  await testMicrosoftBatchSelection();
  await testMicrosoftSource();
  const taskTemp = mkdtempSync(join(tmpdir(), "skillmvp-authorized-ingestion-"));
  try {
    testCloudSnapshotValidator(join(taskTemp, "cloud-snapshot-validator"));
    testRegisteredAggregate(join(taskTemp, "registered-aggregate"));
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-3"), "batch-3");
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-4"), "batch-4");
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-5"), "batch-5");
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-6"), "batch-6");
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-7"), "batch-7");
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-8"), "batch-8");
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-9"), "batch-9");
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-10"), "batch-10");
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-11"), "batch-11");
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-12"), "batch-12");
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-13"), "batch-13");
    testMicrosoftExactBatchCliPause(join(taskTemp, "microsoft-exact-batch-14"), "batch-14");
    const atomicRoot = join(taskTemp, "atomic-boundary");
    const protectedDirectory = join(atomicRoot, "protected");
    const protectedPath = join(protectedDirectory, "evidence.json");
    const atomicTarget = join(atomicRoot, "output.json");
    mkdirSync(protectedDirectory, { recursive: true });
    writeFileSync(protectedPath, "protected evidence\n", "utf8");
    writeJsonAtomic(atomicTarget, { status: "original" });
    const protectedBeforeAtomicAttacks = readFileSync(protectedPath);
    const targetBeforeAtomicAttacks = readFileSync(atomicTarget);
    const atomicBoundary = createWriteBoundary({ allowedRoot: atomicRoot });
    const companions = atomicCompanionPaths(atomicTarget);
    for (const companionPath of [
      companions.temporaryPath,
      companions.backupPath
    ]) {
      symlinkSync(
        protectedDirectory,
        companionPath,
        process.platform === "win32" ? "junction" : "dir"
      );
      assert.throws(
        () =>
          writeJsonAtomic(
            atomicTarget,
            { status: "attacker-controlled" },
            atomicBoundary
          ),
        /pre-existing link/
      );
      assert.deepEqual(readFileSync(protectedPath), protectedBeforeAtomicAttacks);
      assert.deepEqual(readFileSync(atomicTarget), targetBeforeAtomicAttacks);
      removeDirectoryLink(companionPath);
    }

    const stagingPath = join(taskTemp, "candidates.json");
    const catalogPath = join(taskTemp, "courses.json");
    const metadataPath = join(taskTemp, "course-source-metadata.json");
    const receiptPath = join(taskTemp, "receipt.json");
    copyFileSync(resolve("data/normalized/courses.json"), catalogPath);
    copyFileSync(
      resolve("data/normalized/course-source-metadata.json"),
      metadataPath
    );
    const originalCount = readJson<unknown[]>(catalogPath).length;

    const initial = makeDecidedBatch([resource(9001), resource(9002)]);
    assert.ok(
      initial.candidates.every(
        (candidate) =>
          candidate.machineDecision?.outcome === "publish" &&
          candidate.humanReview === null
      )
    );
    writeJsonAtomic(stagingPath, initial);
    const first = promoteCandidates({
      stagingPath,
      candidateIds: initial.candidates.map((candidate) => candidate.candidateId),
      catalogPath,
      metadataPath,
      receiptPath,
      asOf: AS_OF,
      machinePolicy: MIT_OCW_POLICY
    });
    assert.equal(first.inserted, 2);
    assert.equal(readJson<unknown[]>(catalogPath).length, originalCount + 2);

    const second = promoteCandidates({
      stagingPath,
      candidateIds: initial.candidates.map((candidate) => candidate.candidateId),
      catalogPath,
      metadataPath,
      asOf: AS_OF,
      machinePolicy: MIT_OCW_POLICY
    });
    assert.equal(second.unchanged, 2);

    const changed = makeDecidedBatch([
      resource(9001, { title: "Source course 9001 — changed fact" })
    ]);
    writeJsonAtomic(stagingPath, changed);
    const update = promoteCandidates({
      stagingPath,
      candidateIds: [changed.candidates[0].candidateId],
      catalogPath,
      metadataPath,
      asOf: AS_OF,
      machinePolicy: MIT_OCW_POLICY
    });
    assert.equal(update.updated, 1);

    const invalidPricing = makeDecidedBatch([resource(9003, { free: false })]);
    assert.equal(invalidPricing.candidates[0].disposition, "quarantined");
    assert.ok(
      invalidPricing.candidates[0].exceptionCodes.includes("pricing_unactionable")
    );

    const mixed = makeDecidedBatch([
      resource(9010),
      { ...resource(9011), id: undefined },
      { ...resource(9012), topics: {} },
      { ...resource(9013), runs: {} },
      { ...resource(9014), runs: undefined }
    ]);
    assert.equal(mixed.candidates.length, 5);
    const validMixed = mixed.candidates.find(
      (candidate) => candidate.sourceIdentity.providerCourseId === "9010"
    )!;
    const missingIdentity = mixed.candidates.find(
      (candidate) => candidate.sourceIdentity.providerCourseId == null
    )!;
    assert.equal(validMixed.machineDecision?.outcome, "publish");
    for (const malformed of mixed.candidates.filter(
      (candidate) => candidate !== validMixed
    )) {
      assert.equal(malformed.machineDecision?.outcome, "quarantine");
    }
    assert.ok(
      missingIdentity.exceptionCodes.includes("missing_provider_identity")
    );
    assert.equal(
      mixed.candidates.find(
        (candidate) => candidate.sourceIdentity.providerCourseId === "9014"
      )!.availability.status,
      "unknown"
    );

    const duplicateTuple = makeDecidedBatch([
      resource(9020),
      resource(9020, { url: "https://ocw.mit.edu/courses/fixture-9020-b/" })
    ]);
    assert.ok(
      duplicateTuple.candidates.every((candidate) =>
        candidate.exceptionCodes.includes("duplicate_identity")
      )
    );

    const identityAliasInput = buildMitOcxCandidateInput(
      [
        resource(9001, {
          url: "https://ocw.mit.edu/courses/fixture-9001-alias/"
        })
      ],
      {
      asOf: AS_OF,
      receivedAt: DECIDED_AT,
      batchId: "identity-alias"
      }
    );
    identityAliasInput.candidates[0].candidateId = "mit-learn-ocw:9001-alias";
    identityAliasInput.candidates[0].proposedCourseId = "mit-ocw-9001-alias";
    (identityAliasInput.candidates[0].course as { id: string }).id =
      "mit-ocw-9001-alias";
    identityAliasInput.candidates[0].sourceMetadata.courseId =
      "mit-ocw-9001-alias";
    const identityAlias = applyMachinePublicationPolicy(
      ingestCandidateInput(identityAliasInput),
      { asOf: AS_OF, decidedAt: DECIDED_AT, policy: MIT_OCW_POLICY }
    );
    writeJsonAtomic(stagingPath, identityAlias);
    assert.throws(
      () =>
        promoteCandidates({
          stagingPath,
          candidateIds: [identityAlias.candidates[0].candidateId],
          catalogPath,
          metadataPath,
          asOf: AS_OF,
          machinePolicy: MIT_OCW_POLICY
        }),
      /Provider identity collision/
    );

    const tampered = structuredClone(makeDecidedBatch([resource(9030)]));
    (tampered.candidates[0].course as { title: string }).title =
      "Changed after automatic decision";
    assert.equal(
      validateCandidateBatch(tampered, { asOf: AS_OF }).batch.candidates[0]
        .machineDecision,
      null
    );

    assert.equal(isSourceWideAnomaly(2_586, 0), true);
    assert.equal(isSourceWideAnomaly(2_586, 1_000), true);
    assert.equal(isSourceWideAnomaly(2_586, 2_500), false);

    const firstMissing = reconcileWithdrawalState({
      previous: {
        sourceId: MIT_OCW_SOURCE_ID,
        totalAvailable: 2,
        lastSuccessfulAt: "2026-09-20",
        records: {
          "9001": {
            status: "active",
            lastSeenAt: "2026-09-20",
            missingConfirmations: 0
          }
        }
      },
      sourceId: MIT_OCW_SOURCE_ID,
      totalAvailable: 1,
      observedProviderIds: [],
      observedAt: AS_OF,
      providerHealthy: true,
      completeSnapshot: true
    });
    const confirmed = reconcileWithdrawalState({
      previous: firstMissing.state,
      sourceId: MIT_OCW_SOURCE_ID,
      totalAvailable: 1,
      observedProviderIds: [],
      observedAt: "2026-09-22",
      providerHealthy: true,
      completeSnapshot: true
    });
    assert.deepEqual(confirmed.withdrawn, ["9001"]);
    assert.equal(
      withdrawAcceptedBySourceIdentity({
        catalogPath,
        metadataPath,
        sourceId: MIT_OCW_SOURCE_ID,
        providerCourseIds: confirmed.withdrawn,
        withdrawnAt: "2026-09-22"
      }).changed,
      1
    );
    const outage = reconcileWithdrawalState({
      previous: firstMissing.state,
      sourceId: MIT_OCW_SOURCE_ID,
      totalAvailable: 0,
      observedProviderIds: [],
      observedAt: "2026-09-22",
      providerHealthy: false,
      completeSnapshot: true
    });
    assert.equal(outage.state.records["9001"].missingConfirmations, 1);
    assert.equal(outage.withdrawn.length, 0);

    let attempts = 0;
    const eventuallySuccessful = (async () => {
      attempts += 1;
      if (attempts < 3) return new Response("temporary", { status: 503 });
      return Response.json({
        count: 1,
        next: null,
        previous: null,
        results: [resource(9040)]
      });
    }) as typeof fetch;
    assert.equal(
      (
        await fetchMitOcxCourses({
          limit: 20,
          maxAttempts: 3,
          timeoutMs: 100,
          fetchImpl: eventuallySuccessful
        })
      ).attempts,
      3
    );
    let unauthorizedAttempts = 0;
    const unauthorized = (async () => {
      unauthorizedAttempts += 1;
      return new Response("unauthorized", { status: 401 });
    }) as typeof fetch;
    await assert.rejects(
      fetchMitOcxCourses({
        limit: 20,
        maxAttempts: 3,
        timeoutMs: 100,
        fetchImpl: unauthorized
      }),
      /HTTP 401.*1 attempt/
    );
    assert.equal(unauthorizedAttempts, 1);

    const cliRoot = join(taskTemp, "cli");
    prepareCliFixture(cliRoot);
    const snapshotPath = join(cliRoot, "snapshot.json");
    const snapshot = {
      count: 20,
      next: null,
      previous: null,
      results: Array.from({ length: 20 }, (_, index) => resource(9100 + index))
    };
    writeJsonAtomic(snapshotPath, snapshot);
    const beforeAttack = protectedBytes(cliRoot);
    const overwriteAttempt = runCli(cliRoot, [
      "--input-snapshot",
      "snapshot.json",
      "--limit",
      "20",
      "--workspace",
      "data/staging/review",
      "--evidence-output",
      "data/normalized/courses.json"
    ]);
    assert.notEqual(overwriteAttempt.status, 0);
    assert.match(overwriteAttempt.stderr, /outside isolated boundary/);
    assertProtectedBytesEqual(beforeAttack, protectedBytes(cliRoot));
    assert.equal(existsSync(join(cliRoot, "data", "staging", "review")), false);

    for (const collisionTarget of [
      "data/staging/review/source-state.json",
      "data/staging/review/latest.json",
      "data/staging/review/accepted/courses.json"
    ]) {
      const collisionAttempt = runCli(cliRoot, [
        "--input-snapshot",
        "snapshot.json",
        "--limit",
        "20",
        "--workspace",
        "data/staging/review",
        "--evidence-output",
        collisionTarget
      ]);
      assert.notEqual(collisionAttempt.status, 0);
      assert.match(collisionAttempt.stderr, /destinations must be unique/);
      assertProtectedBytesEqual(beforeAttack, protectedBytes(cliRoot));
      assert.equal(existsSync(join(cliRoot, "data", "staging", "review")), false);
    }

    const linkPath = join(cliRoot, "data", "staging", "normalized-link");
    let linkCreated = false;
    try {
      symlinkSync(
        join(cliRoot, "data", "normalized"),
        linkPath,
        process.platform === "win32" ? "junction" : "dir"
      );
      linkCreated = true;
    } catch (error) {
      if (process.platform !== "win32") throw error;
    }
    if (linkCreated) {
      const aliasAttempt = runCli(cliRoot, [
        "--input-snapshot",
        "snapshot.json",
        "--limit",
        "20",
        "--workspace",
        "data/staging/normalized-link"
      ]);
      assert.notEqual(aliasAttempt.status, 0);
      assert.match(aliasAttempt.stderr, /outside isolated boundary/);
      assertProtectedBytesEqual(beforeAttack, protectedBytes(cliRoot));
      rmSync(linkPath);
    }

    const liveBlocked = runCli(cliRoot, [
      "--live",
      "--limit",
      "20",
      "--workspace",
      "data/staging/review"
    ]);
    assert.notEqual(liveBlocked.status, 0);
    assert.match(liveBlocked.stderr, /Live MIT Learn access is disabled/);
    assertProtectedBytesEqual(beforeAttack, protectedBytes(cliRoot));

    const firstRun = runCli(cliRoot, [
      "--input-snapshot",
      "snapshot.json",
      "--limit",
      "20",
      "--as-of",
      AS_OF,
      "--workspace",
      "data/staging/review"
    ]);
    assert.equal(firstRun.status, 0, firstRun.stderr);
    snapshot.results[0] = resource(9100, {
      title: "Source course 9100 — changed fact"
    });
    writeJsonAtomic(snapshotPath, snapshot);
    const secondRun = runCli(cliRoot, [
      "--input-snapshot",
      "snapshot.json",
      "--limit",
      "20",
      "--as-of",
      AS_OF,
      "--workspace",
      "data/staging/review"
    ]);
    assert.equal(secondRun.status, 0, secondRun.stderr);
    const thirdRun = runCli(cliRoot, [
      "--input-snapshot",
      "snapshot.json",
      "--limit",
      "20",
      "--as-of",
      "2026-09-22",
      "--workspace",
      "data/staging/review"
    ]);
    assert.equal(thirdRun.status, 0, thirdRun.stderr);

    const runsDirectory = join(cliRoot, "data", "staging", "review", "runs");
    const runIds = readdirSync(runsDirectory).sort();
    assert.equal(runIds.length, 3);
    const runArtifacts = runIds.map((runId) => ({
      runId,
      audit: readJson<{
        receivedAt: string;
        decidedAt: string;
        decisions: unknown[];
      }>(join(runsDirectory, runId, "audit.json")),
      candidates: readJson<{
        candidates: Array<{
          discoveredAt: string;
          course: { title: string };
        }>;
      }>(join(runsDirectory, runId, "candidates.json")),
      receipt: readJson<{ updated: number; refreshed: number }>(
        join(runsDirectory, runId, "promotion-receipt.json")
      )
    }));
    assert.equal(new Set(runArtifacts.map((item) => item.runId)).size, 3);
    assert.ok(
      runArtifacts.every(
        (item) =>
          item.audit.decisions.length === 20 &&
          item.audit.receivedAt === item.audit.decidedAt &&
          !item.audit.decidedAt.endsWith("T00:00:00.000Z")
      )
    );
    assert.equal(
      runArtifacts[0].candidates.candidates[0].course.title,
      "Source course 9100"
    );
    assert.equal(
      runArtifacts[1].candidates.candidates[0].course.title,
      "Source course 9100 — changed fact"
    );
    assert.equal(runArtifacts[1].receipt.updated, 1);
    assert.equal(runArtifacts[1].receipt.refreshed, 19);
    assert.equal(runArtifacts[2].receipt.updated, 0);
    assert.equal(runArtifacts[2].receipt.refreshed, 20);
    assert.equal(
      runArtifacts[2].candidates.candidates[0].discoveredAt,
      AS_OF
    );
    const priorAuditBytes = new Map(
      runIds.map((runId) => [
        runId,
        readFileSync(join(runsDirectory, runId, "audit.json"))
      ])
    );
    const assertPriorAuditsUnchanged = () => {
      assert.deepEqual(readdirSync(runsDirectory).sort(), runIds);
      for (const [runId, bytes] of priorAuditBytes) {
        assert.deepEqual(
          readFileSync(join(runsDirectory, runId, "audit.json")),
          bytes
        );
      }
    };

    const exportsPath = join(cliRoot, "data", "staging", "review", "exports");
    symlinkSync(
      runsDirectory,
      exportsPath,
      process.platform === "win32" ? "junction" : "dir"
    );
    const linkedExportAttempt = runCli(cliRoot, [
      "--input-snapshot",
      "snapshot.json",
      "--limit",
      "20",
      "--workspace",
      "data/staging/review",
      "--evidence-output",
      `data/staging/review/exports/${runIds[0]}/audit.json`
    ]);
    assert.notEqual(linkedExportAttempt.status, 0);
    assert.match(
      linkedExportAttempt.stderr,
      /Export path contains a pre-existing link/
    );
    assertProtectedBytesEqual(beforeAttack, protectedBytes(cliRoot));
    assertPriorAuditsUnchanged();
    removeDirectoryLink(exportsPath);

    mkdirSync(exportsPath, { recursive: true });
    const hardLinkedExport = join(exportsPath, "historical-audit.json");
    linkSync(
      join(runsDirectory, runIds[0], "audit.json"),
      hardLinkedExport
    );
    const hardLinkedExportAttempt = runCli(cliRoot, [
      "--input-snapshot",
      "snapshot.json",
      "--limit",
      "20",
      "--workspace",
      "data/staging/review",
      "--evidence-output",
      "data/staging/review/exports/historical-audit.json"
    ]);
    assert.notEqual(hardLinkedExportAttempt.status, 0);
    assert.match(
      hardLinkedExportAttempt.stderr,
      /cannot share file identity with operational or historical evidence/
    );
    assertProtectedBytesEqual(beforeAttack, protectedBytes(cliRoot));
    assertPriorAuditsUnchanged();
    assertProtectedBytesEqual(beforeAttack, protectedBytes(cliRoot));

    console.log(
      "[check:authorized-ingestion] PASS — offline atomic writes reject pre-existing temporary/backup links and create temporaries exclusively; CLI isolation rejects protected, colliding, canonical alias, linked export-root, and hard-linked historical audit targets without byte changes; missing/malformed identities and records quarantine independently; source tuples are unique; immutable same-day run evidence survives updates; refreshes are distinct from changed facts; live access defaults off; retries, anomaly stops, and withdrawal safety remain bounded."
    );
  } finally {
    rmSync(taskTemp, { recursive: true, force: true });
  }
};

main().catch((error) => {
  console.error(
    `[check:authorized-ingestion] ${
      error instanceof Error ? error.message : String(error)
    }`
  );
  process.exit(1);
});
