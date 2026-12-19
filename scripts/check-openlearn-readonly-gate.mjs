import assert from "node:assert/strict";
import { assessOpenLearnDiscovery, openLearnPilotContract as c } from "./lib/openlearn-readonly-gate.mjs";

const now = Date.parse("2026-12-19T13:00:00Z");
const selected = c.approved.map(({ learnerUrl, ...record }) => record);
const learners = c.approved.map(({ learnerUrl, title }) => ({
  url: learnerUrl, finalUrl: learnerUrl, title, observedAt: now, status: 200, redirected: false, contentType: "text/html"
}));
const graphEvidence = { endpoint: c.endpoint, graph: c.graph, dataset: c.dataset, license: c.license, status: 200, observedAt: now, records: selected };
const run = (graph = graphEvidence, observations = learners) => assessOpenLearnDiscovery({ graphEvidence: graph, learnerEvidence: observations, now });
const expected = run();
assert.equal(expected.status, "discovery_ready");
assert.equal(expected.records.length, 3);
assert.deepEqual(expected.records.map(({ id }) => id), ["30117", "326785", "354151"]);
assert.deepEqual(Object.keys(expected.records[0]).sort(), ["attribution", "id", "learnerUrl", "sourceSubject", "title"]);
assert.equal(expected.productionWrites, false);
assert.equal(expected.publicationAllowed, false);
const patch = (change) => [{ ...learners[0], ...change }, ...learners.slice(1)];
for (const [result, reason] of [
  [run({ ...graphEvidence, records: [selected[0], selected[0], selected[2]] }), "graph_identity_mismatch"],
  [run({ ...graphEvidence, graph: "http://data.open.ac.uk/context/unrelated" }), "graph_unverified"],
  [run(graphEvidence, [...learners.slice(0, 2), learners[0]]), "learner_identity_mismatch"],
  [run(graphEvidence, patch({ status: 403 })), "learner_http_unverified"],
  [run(graphEvidence, patch({ status: 429 })), "learner_http_unverified"],
  [run(graphEvidence, patch({ finalUrl: "https://www.open.edu/openlearn/other", redirected: true })), "learner_redirect"],
  [run(graphEvidence, patch({ title: "Access denied" })), "learner_title_unverified"],
  [run(graphEvidence, patch({ observedAt: now - c.maximumEvidenceAgeMs - 1 })), "learner_evidence_stale"],
  [run(graphEvidence, patch({ observedAt: now + 1 })), "learner_evidence_stale"]
]) assert.deepEqual(result, { status: "paused", reason, records: [], productionWrites: false, publicationAllowed: false });
console.log("OpenLearn offline pilot gate: 3 exact hypothetical matches; all negative cases pause without writes.");
