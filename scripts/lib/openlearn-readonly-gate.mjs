import { readFileSync } from "node:fs";

const fixture = JSON.parse(readFileSync(new URL("../../docs/issue-135-openlearn-graph-fixture.json", import.meta.url), "utf8"));
const approved = Object.freeze(["30117", "326785", "354151"].map((id) => Object.freeze({
  ...fixture.records.find((row) => row.id === id),
  learnerUrl: fixture.landingEvidence[id].url
})));

export const openLearnPilotContract = Object.freeze({
  source: "openlearn-metadata-graph",
  endpoint: "https://data.open.ac.uk/query",
  graph: "http://data.open.ac.uk/context/openlearn2",
  dataset: "https://data.open.ac.uk/datasets#openlearn2",
  license: "https://creativecommons.org/licenses/by/3.0/",
  graphRequestLimit: 1,
  learnerRequestLimit: 3,
  timeoutMs: 7000,
  maxRetries: 0,
  graphByteLimit: 32768,
  learnerByteLimit: 1048576,
  redirects: "manual",
  maximumEvidenceAgeMs: 60 * 60 * 1000,
  approved
});

// Offline evaluator only. This module has no network or data-writing path.
// A future reviewed fetcher must parse HTML authoritative title separately
// from RDF, enforce the request caps, and never retry/bypass 401, 403 or 429.
export function assessOpenLearnDiscovery({ graphEvidence, learnerEvidence, now }) {
  const c = openLearnPilotContract;
  const paused = (reason) => ({ status: "paused", reason, records: [], productionWrites: false, publicationAllowed: false });
  if (!Number.isFinite(now)) return paused("invalid_observation_clock");
  const fresh = (at) => Number.isFinite(at) && at <= now && now - at <= c.maximumEvidenceAgeMs;
  if (graphEvidence?.graph !== c.graph || graphEvidence?.endpoint !== c.endpoint ||
      graphEvidence?.dataset !== c.dataset || graphEvidence?.license !== c.license ||
      graphEvidence?.status !== 200 || !fresh(graphEvidence?.observedAt)) return paused("graph_unverified");
  const rows = graphEvidence.records;
  if (!Array.isArray(rows) || rows.length !== approved.length || rows.some((row) => !row) ||
      new Set(rows.map(({ id }) => id)).size !== approved.length) return paused("graph_identity_mismatch");
  if (!Array.isArray(learnerEvidence) || learnerEvidence.length !== approved.length ||
      learnerEvidence.some((row) => !row) || new Set(learnerEvidence.map(({ url }) => url)).size !== approved.length) {
    return paused("learner_identity_mismatch");
  }

  const records = [];
  for (const exact of approved) {
    const row = rows.find(({ id }) => id === exact.id);
    if (!row || ["subject", "title", "type", "graphUrl"].some((key) => row[key] !== exact[key])) {
      return paused("graph_identity_mismatch");
    }
    const landing = learnerEvidence.find(({ url }) => url === exact.learnerUrl);
    if (!landing) return paused("learner_identity_mismatch");
    if (landing.status !== 200) return paused("learner_http_unverified");
    if (landing.finalUrl !== exact.learnerUrl || landing.redirected !== false) return paused("learner_redirect");
    if (!fresh(landing.observedAt)) return paused("learner_evidence_stale");
    if (landing.title !== exact.title || landing.contentType !== "text/html") return paused("learner_title_unverified");
    records.push({
      id: exact.id, title: exact.title, sourceSubject: exact.subject, learnerUrl: exact.learnerUrl,
      attribution: {
        creator: "The Open University", dataset: c.dataset, graph: c.graph, license: c.license,
        changes: "Selected listing metadata and independently checked learner links."
      }
    });
  }
  return { status: "discovery_ready", records, productionWrites: false, publicationAllowed: false };
}
