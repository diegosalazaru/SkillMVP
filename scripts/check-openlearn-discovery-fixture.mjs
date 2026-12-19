import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const fixture = JSON.parse(readFileSync(new URL("../docs/issue-135-openlearn-graph-fixture.json", import.meta.url), "utf8"));
const dataset = "https://data.open.ac.uk/datasets#openlearn2";
const graph = "http://data.open.ac.uk/context/openlearn2";
const license = "https://creativecommons.org/licenses/by/3.0/";
const ontology = "http://data.open.ac.uk/openlearn/ontology/";
const learnerRoot = "https://www.open.edu/openlearn/";
const approvedIds = ["30117", "319345", "323376", "326785", "354151"];
const courseTypes = new Set([ontology + "OpenCourse", ontology + "OpenCourseware"]);

function inspect(input) {
  assert.equal(input.graph, graph);
  assert.equal(input.dataset, dataset);
  assert.equal(input.license, license);
  assert.ok(Array.isArray(input.records) && input.records.length <= 8);
  assert.ok(input.records.every(({ id }) => approvedIds.includes(id)));
  const titles = [];
  const quarantined = [];
  for (const id of approvedIds) {
    const rows = input.records.filter((row) => row.id === id);
    if (rows.length !== 1) {
      quarantined.push({ id, reason: rows.length ? "ambiguous_graph_identity" : "missing_graph_identity" });
      continue;
    }
    const [{ subject, type, title, graphUrl }] = rows;
    const evidence = input.landingEvidence[id];
    if (!courseTypes.has(type) ||
        typeof title !== "string" || !title.trim() ||
        !/^http:\/\/data\.open\.ac\.uk\/openlearn\/[a-z\d/-]+$/.test(subject) ||
        graphUrl !== subject.replace("http://data.open.ac.uk/", "http://www.open.edu/")) {
      quarantined.push({ id, reason: "unsupported_graph_record" });
      continue;
    }
    if (evidence?.status !== "matched-title" || !evidence.url?.startsWith(learnerRoot)) {
      quarantined.push({ id, reason: evidence?.status === "provider-warning" ? "provider_warning" : "landing_unverified" });
      continue;
    }
    const landing = new URL(evidence.url);
    const graphSlug = subject.split("/").at(-2);
    if (landing.pathname.split("/").filter(Boolean).at(-1) !== graphSlug ||
        landing.search || landing.hash) {
      quarantined.push({ id, reason: "landing_identity_mismatch" });
      continue;
    }
    titles.push({ id, title, subject, url: landing.href, attribution: { creator: "The Open University", dataset, graph, license, changes: "Selected listing metadata and independently checked learner links." } });
  }
  return { titles, quarantined };
}

const report = inspect(fixture);
assert.deepEqual(report.titles.map(({ id }) => id), ["30117", "326785", "354151"]);
assert.deepEqual(report.quarantined, [
  { id: "319345", reason: "provider_warning" },
  { id: "323376", reason: "ambiguous_graph_identity" }
]);
for (const item of report.titles) assert.deepEqual(Object.keys(item).sort(), ["attribution", "id", "subject", "title", "url"]);
assert.throws(() => inspect({ ...fixture, graph: "http://data.open.ac.uk/context/another" }));
const change = (id, patch) => ({ ...fixture, landingEvidence: { ...fixture.landingEvidence, [id]: { ...fixture.landingEvidence[id], ...patch } } });
assert.ok(inspect(change("30117", { url: "https://www.open.edu/openlearn/different-course" })).quarantined.some(({ id, reason }) => id === "30117" && reason === "landing_identity_mismatch"));
assert.ok(inspect(change("326785", { url: "https://other.invalid/openlearn/project-governance-and-project-management-office-pmo" })).quarantined.some(({ id, reason }) => id === "326785" && reason === "landing_unverified"));
assert.ok(inspect({ ...fixture, records: fixture.records.filter(({ id }) => id !== "354151") }).quarantined.some(({ id, reason }) => id === "354151" && reason === "missing_graph_identity"));
console.log("OpenLearn discovery fixture: 3 matched; 2 quarantined; no network or publication.");
