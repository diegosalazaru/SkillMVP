import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync
} from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";

import { AcceptedSourceMetadataSchema } from "../src/lib/schema/candidate";
import { currentDate, getArgument } from "./lib/cli-args";
import {
  applyMachinePublicationPolicy,
  assertDistinctWriteTargets,
  buildBatchReport,
  canonicalPathForWrite,
  createWriteBoundary,
  ingestCandidateInput,
  promoteCandidates,
  withdrawAcceptedBySourceIdentity,
  writeJsonAtomic
} from "./lib/candidate-pipeline";
import {
  AuthorizedSourceState,
  isSourceWideAnomaly,
  reconcileWithdrawalState
} from "./lib/authorized-cycle";
import {
  buildMitOcxCandidateInput,
  categoryCounts,
  fetchMitOcxCourses,
  MIT_OCW_POLICY,
  MIT_OCW_SOURCE_ID,
  parseMitOcxListResponse
} from "./lib/mit-learn-ocw";

import {
  buildMicrosoftLearnCandidateInput,
  fetchMicrosoftLearnPaths,
  MICROSOFT_AVAILABLE_PILOT_PATHS,
  MICROSOFT_MAX_ATTEMPTS,
  MICROSOFT_POLICY,
  MICROSOFT_REQUEST_TIMEOUT_MS,
  MICROSOFT_REVISION,
  MICROSOFT_SOURCE_ID,
  microsoftBatchPaths,
  readMicrosoftBatch
} from "./lib/microsoft-learn-source";
import { ACADEMY_COUNT, ACADEMY_EXPORT, ACADEMY_POLICY, ACADEMY_SOURCE_ID,
  buildAcademyCandidates, loadAcademySnapshot } from "./lib/data-europa-academy";

const productionCatalog = resolve("data/normalized/courses.json");
const productionMetadata = resolve(
  "data/normalized/course-source-metadata.json"
);
const productionManifest = resolve("data/decision-grade-manifest.json");
const stagingRoot = resolve("data/staging");
const protectedProductionPaths = [
  productionCatalog,
  productionMetadata,
  productionManifest
];
const MAX_RETAINED_RUNS = 25;

const digestFile = (path: string) =>
  createHash("sha256").update(readFileSync(path)).digest("hex");

const readJson = <T>(path: string): T =>
  JSON.parse(readFileSync(path, "utf8")) as T;

const productionDigests = () => ({
  catalog: digestFile(productionCatalog),
  metadata: digestFile(productionMetadata),
  manifest: digestFile(productionManifest)
});

const assertProductionUnchanged = (
  before: ReturnType<typeof productionDigests>
) => {
  const after = productionDigests();
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    throw new Error("Production invariant failed: protected data changed.");
  }
  return after;
};

const lstatIfPresent = (path: string) => {
  try {
    return lstatSync(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
};

const isWithinPath = (root: string, target: string) => {
  const relation = relative(root, target);
  return (
    relation === "" || (!relation.startsWith("..") && !isAbsolute(relation))
  );
};

const samePath = (left: string, right: string) =>
  process.platform === "win32"
    ? left.toLowerCase() === right.toLowerCase()
    : left === right;

const assertLinkFreeExistingPath = (root: string, target: string) => {
  const resolvedRoot = resolve(root);
  const resolvedTarget = resolve(target);
  if (!isWithinPath(resolvedRoot, resolvedTarget)) {
    throw new Error(
      `Export must remain inside its isolated export root: ${target}`
    );
  }
  const relation = relative(resolvedRoot, resolvedTarget);
  const segments = relation === "" ? [] : relation.split(/[\\/]+/);
  let cursor = resolvedRoot;
  for (const segment of ["", ...segments]) {
    if (segment) cursor = resolve(cursor, segment);
    if (lstatIfPresent(cursor)?.isSymbolicLink()) {
      throw new Error(`Export path contains a pre-existing link: ${cursor}`);
    }
  }
};

const collectOperationalFiles = (path: string): string[] => {
  const stats = lstatIfPresent(path);
  if (!stats || stats.isSymbolicLink()) return [];
  if (!stats.isDirectory()) return [path];
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) =>
    collectOperationalFiles(resolve(path, entry.name))
  );
};

const fileIdentity = (path: string) => {
  const stats = lstatIfPresent(path);
  return stats && !stats.isDirectory() && !stats.isSymbolicLink()
    ? `${stats.dev}:${stats.ino}`
    : null;
};

const assertExportIsIndependent = ({
  exportPath,
  workspace,
  operationalRoots,
  operationalFiles
}: {
  exportPath: string;
  workspace: string;
  operationalRoots: string[];
  operationalFiles: string[];
}) => {
  const exportRoot = resolve(workspace, "exports");
  assertLinkFreeExistingPath(exportRoot, exportPath);
  const canonicalExport = canonicalPathForWrite(exportPath);
  for (const root of operationalRoots) {
    if (isWithinPath(canonicalPathForWrite(root), canonicalExport)) {
      throw new Error(
        `Export cannot target an operational or historical run path: ${exportPath}`
      );
    }
  }
  for (const file of operationalFiles) {
    if (samePath(canonicalPathForWrite(file), canonicalExport)) {
      throw new Error(
        `Export cannot target an operational or historical file: ${exportPath}`
      );
    }
  }

  const exportIdentity = fileIdentity(exportPath);
  if (!exportIdentity) return;
  const forbiddenIdentities = new Set(
    [...operationalRoots.flatMap(collectOperationalFiles), ...operationalFiles]
      .map(fileIdentity)
      .filter((identity): identity is string => identity !== null)
  );
  if (forbiddenIdentities.has(exportIdentity)) {
    throw new Error(
      `Export cannot share file identity with operational or historical evidence: ${exportPath}`
    );
  }
};

const acquireLock = (
  path: string,
  boundary: ReturnType<typeof createWriteBoundary>
) => {
  boundary.assertWritable(path);
  mkdirSync(dirname(path), { recursive: true });
  if (existsSync(path)) {
    const ageMs = Date.now() - statSync(path).mtimeMs;
    if (ageMs > 30 * 60 * 1000) rmSync(path);
  }
  try {
    return openSync(path, "wx");
  } catch {
    throw new Error(`Another isolated ingestion run holds the lock: ${path}`);
  }
};

const pruneRunHistory = (
  runsDirectory: string,
  boundary: ReturnType<typeof createWriteBoundary>
) => {
  if (!existsSync(runsDirectory)) return;
  const runDirectories = readdirSync(runsDirectory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => resolve(runsDirectory, entry.name))
    .sort();
  for (const runDirectory of runDirectories.slice(0, -MAX_RETAINED_RUNS)) {
    boundary.assertWritable(runDirectory);
    rmSync(runDirectory, { recursive: true });
  }
};

const preserveDiscoveryDates = <T extends {
  candidates: Array<{ sourceIdentity: { sourceId: string; providerCourseId: string | null }; discoveredAt: string }>;
}>(
  input: T,
  metadataPath: string
) => {
  const metadata = AcceptedSourceMetadataSchema.array().parse(
    readJson<unknown>(metadataPath)
  );
  const firstSeenByIdentity = new Map(
    metadata.flatMap((item) => {
      const identity = item.ingestion?.sourceIdentity;
      return identity
        ? [
            [
              `${identity.sourceId}\u0000${identity.providerCourseId}`,
              item.ingestion!.discoveredAt
            ] as const
          ]
        : [];
    })
  );
  return {
    ...input,
    candidates: input.candidates.map((candidate) => {
      const providerCourseId = candidate.sourceIdentity.providerCourseId;
      const original = providerCourseId
        ? firstSeenByIdentity.get(
            `${candidate.sourceIdentity.sourceId}\u0000${providerCourseId}`
          )
        : undefined;
      return original ? { ...candidate, discoveredAt: original } : candidate;
    })
  };
};

const run = async () => {
  const asOf = getArgument("--as-of", { fallback: currentDate() })!;
  const limit = Number(getArgument("--limit", { fallback: "50" }));
  const sourceId = getArgument("--source", { fallback: MIT_OCW_SOURCE_ID });
  if (sourceId !== MIT_OCW_SOURCE_ID && sourceId !== MICROSOFT_SOURCE_ID && sourceId !== ACADEMY_SOURCE_ID) {
    throw new Error("Unrecognized authorized source.");
  }
  const microsoft = sourceId === MICROSOFT_SOURCE_ID;
  const academy = sourceId === ACADEMY_SOURCE_ID;
  const batchArgument = getArgument("--microsoft-batch", { required: process.argv.includes("--microsoft-batch") });
  if (!microsoft && batchArgument !== undefined) throw new Error("--microsoft-batch applies only to Microsoft Learn.");
  const microsoftBatch = readMicrosoftBatch(batchArgument);
  const microsoftExactCount = microsoftBatchPaths(microsoftBatch).length;
  const microsoftMinimum = microsoftBatch === "canary" ? 20 : Math.max(20, microsoftExactCount);
  const policy = microsoft ? MICROSOFT_POLICY : academy ? ACADEMY_POLICY : MIT_OCW_POLICY;
  const permissionStatus = microsoft ? "cc_by_4_repository_metadata_only" : academy ? "cc_by_4_first_party_export_facts_only" : "pending_external_confirmation";
  const workspace = resolve(
    getArgument("--workspace", {
      fallback: microsoft ? "data/staging/issue-135-microsoft-learn" + (microsoftBatch === "canary" ? "" : "-" + microsoftBatch) : academy ? "data/staging/issue-135-data-europa-academy" : "data/staging/issue-135-mit-ocw"
    })!
  );
  const snapshotArgument = getArgument("--input-snapshot");
  const snapshotPath = snapshotArgument ? resolve(snapshotArgument) : undefined;
  const liveRequested = process.argv.includes("--live");
  const evidenceOutputArgument = getArgument("--evidence-output");
  const evidenceOutput = evidenceOutputArgument
    ? resolve(evidenceOutputArgument)
    : undefined;

  if (!Number.isInteger(limit) || limit < 20 || limit > 50) {
    throw new Error("--limit must be an integer from 20 through 50.");
  }
  if ((snapshotPath ? 1 : 0) + (liveRequested ? 1 : 0) !== 1) {
    throw new Error(
      "Choose exactly one source mode: --input-snapshot for offline evaluation or --live after permission is documented."
    );
  }
  if (academy && (liveRequested || asOf !== currentDate())) {
    throw new Error("Academy requires --input-snapshot with fresh UTC evidence; direct live ingestion is disabled.");
  }
  if (microsoft && asOf !== currentDate()) {
    throw new Error("A live Microsoft observation must use the current UTC date.");
  }
  if (microsoft && (!liveRequested || process.env.SKILLMVP_MS_LEARN_GITHUB_PILOT_AUTHORIZED !== "1")) {
    throw new Error("Microsoft GitHub pilot requires --live and explicit isolated-run opt-in.");
  }
  if (
    !microsoft && !academy && liveRequested &&
    process.env.SKILLMVP_MIT_LEARN_LIVE_ACCESS_AUTHORIZED !== "1"
  ) {
    throw new Error(
      "Live MIT Learn access is disabled: source-use permission is not documented."
    );
  }
  if (snapshotPath && !existsSync(snapshotPath)) {
    throw new Error(`Offline snapshot does not exist: ${snapshotPath}`);
  }

  const stagingBoundary = createWriteBoundary({
    allowedRoot: stagingRoot,
    protectedPaths: protectedProductionPaths
  });
  stagingBoundary.assertWritable(workspace);
  if (
    canonicalPathForWrite(workspace) === canonicalPathForWrite(stagingRoot)
  ) {
    throw new Error("The isolated workspace must be a child of data/staging.");
  }
  const boundary = createWriteBoundary({
    allowedRoot: workspace,
    protectedPaths: protectedProductionPaths
  });

  const executedAt = new Date().toISOString();
  const runId = `${executedAt.replace(/[:.]/g, "-")}-${randomUUID()}`;
  const runsDirectory = resolve(workspace, "runs");
  const runDirectory = resolve(runsDirectory, runId);
  const stagingPath = resolve(runDirectory, "candidates.json");
  const receiptPath = resolve(runDirectory, "promotion-receipt.json");
  const auditPath = resolve(runDirectory, "audit.json");
  const reportPath = resolve(runDirectory, "report.json");
  const acceptedDirectory = resolve(workspace, "accepted");
  const catalogPath = resolve(acceptedDirectory, "courses.json");
  const metadataPath = resolve(
    acceptedDirectory,
    "course-source-metadata.json"
  );
  const statePath = resolve(workspace, "source-state.json");
  const latestPath = resolve(workspace, "latest.json");
  const lockPath = resolve(workspace, ".run.lock");
  const allDestinations = [
    stagingPath,
    receiptPath,
    auditPath,
    reportPath,
    catalogPath,
    metadataPath,
    statePath,
    latestPath,
    lockPath,
    ...(evidenceOutput ? [evidenceOutput] : [])
  ];
  for (const destination of allDestinations) boundary.assertWritable(destination);
  assertDistinctWriteTargets([
    ...allDestinations,
    ...(snapshotPath ? [snapshotPath] : [])
  ]);
  if (evidenceOutput) {
    assertExportIsIndependent({
      exportPath: evidenceOutput,
      workspace,
      operationalRoots: [runsDirectory, acceptedDirectory],
      operationalFiles: [
        statePath,
        latestPath,
        lockPath,
        ...protectedProductionPaths,
        ...(snapshotPath ? [snapshotPath] : [])
      ]
    });
    createWriteBoundary({
      allowedRoot: resolve(workspace, "exports"),
      protectedPaths: [
        ...protectedProductionPaths,
        statePath,
        latestPath,
        lockPath
      ]
    }).assertWritable(evidenceOutput);
  }

  const productionBefore = productionDigests();
  const academySnapshot = academy ? loadAcademySnapshot(snapshotPath!, asOf) : undefined;
  const academyDiscovery = academySnapshot ? {
    response: {count: academySnapshot.records.length, results: academySnapshot.records},
    attempts: 0, mode: "snapshot" as const, requestUrl: ACADEMY_EXPORT
  } : undefined;
  const mitDiscovery = !microsoft && !academy ? (snapshotPath
    ? {
        response: parseMitOcxListResponse(readJson<unknown>(snapshotPath), limit),
        attempts: 0,
        requestUrl: "snapshot:" + relative(process.cwd(), snapshotPath),
        mode: "snapshot" as const
      }
    : await fetchMitOcxCourses({ limit })) : undefined;
  const microsoftDiscovery = microsoft ? await fetchMicrosoftLearnPaths({ limit, batch: microsoftBatch }) : undefined;
  const discovery = microsoftDiscovery ?? academyDiscovery ?? mitDiscovery!;
  const observations = microsoftDiscovery?.response.results.map(({ slug, sourceRecordDigest, directAvailable, reason }) =>
    ({ slug, sourceRecordDigest, directAvailable, reason: reason ?? null })
  );

  const lock = acquireLock(lockPath, boundary);
  try {
    const previousState = existsSync(statePath)
      ? readJson<AuthorizedSourceState & { microsoftBatch?: string }>(statePath)
      : undefined;
    if (previousState && previousState.sourceId !== sourceId) {
      throw new Error("The isolated workspace belongs to a different source.");
    }
    if (microsoft && previousState && (previousState.microsoftBatch ?? "canary") !== microsoftBatch) {
      throw new Error("The isolated workspace belongs to a different Microsoft batch.");
    }
    if (existsSync(runDirectory)) {
      throw new Error(`Immutable run directory already exists: ${runDirectory}`);
    }
    boundary.assertWritable(runDirectory);
    mkdirSync(runDirectory, { recursive: true });
    boundary.assertWritable(acceptedDirectory);
    mkdirSync(acceptedDirectory, { recursive: true });
    if (!existsSync(catalogPath)) {
      boundary.assertWritable(catalogPath);
      copyFileSync(productionCatalog, catalogPath);
    }
    if (!existsSync(metadataPath)) {
      boundary.assertWritable(metadataPath);
      copyFileSync(productionMetadata, metadataPath);
    }

    const belowDiscoveryMinimum = microsoft && discovery.response.count < microsoftMinimum;
    const sourcePaused = belowDiscoveryMinimum || isSourceWideAnomaly(
      previousState?.totalAvailable,
      discovery.response.count
    );
    if (sourcePaused) {
      const pausedReport = {
        runId,
        sourceId,
        executedAt,
        asOf,
        sourceMode: discovery.mode,
        sourcePaused: true,
        reason: belowDiscoveryMinimum ? "below_microsoft_pilot_minimum" : "source_wide_count_anomaly",
        ...(microsoft ? { sourceRevision: MICROSOFT_REVISION, microsoftBatch, discovered: discovery.response.results.length } : {}),
        previousTotal: previousState?.totalAvailable ?? null,
        observedTotal: discovery.response.count,
        published: 0,
        permissionStatus,
        productionTargetsChanged: false
      };
      writeJsonAtomic(auditPath, { runId, decisions: [], ...(observations ? { observations } : {}) }, boundary);
      writeJsonAtomic(receiptPath, { runId, promoted: 0 }, boundary);
      writeJsonAtomic(reportPath, pausedReport, boundary);
      writeJsonAtomic(
        latestPath,
        { runId, runDirectory: relative(workspace, runDirectory), sourcePaused: true },
        boundary
      );
      if (evidenceOutput) writeJsonAtomic(evidenceOutput, pausedReport, boundary);
      pruneRunHistory(runsDirectory, boundary);
      assertProductionUnchanged(productionBefore);
      return pausedReport;
    }

    const batchId = sourceId + "-" + runId;
    const batchArgs = { asOf, receivedAt: executedAt, batchId };
    const rawInput = preserveDiscoveryDates(
      microsoftDiscovery
        ? buildMicrosoftLearnCandidateInput(microsoftDiscovery.response.results, batchArgs)
        : academySnapshot ? buildAcademyCandidates(academySnapshot, batchArgs)
        : buildMitOcxCandidateInput(mitDiscovery!.response.results, batchArgs),
      metadataPath
    );
    const staged = ingestCandidateInput(rawInput);
    const decided = applyMachinePublicationPolicy(staged, {
      asOf,
      decidedAt: executedAt,
      policy
    });
    writeJsonAtomic(stagingPath, decided, boundary);

    const publishIds = decided.candidates
      .filter((candidate) => candidate.machineDecision?.outcome === "publish")
      .map((candidate) => candidate.candidateId);
    const belowPublishMinimum = (microsoft && publishIds.length < microsoftMinimum) ||
      (academy && publishIds.length !== ACADEMY_COUNT);
    const receipt =
      publishIds.length > 0 && !belowPublishMinimum
        ? promoteCandidates({
            stagingPath,
            candidateIds: publishIds,
            catalogPath,
            metadataPath,
            receiptPath,
            asOf,
            machinePolicy: policy,
            writeBoundary: boundary
          })
        : {
            batchId,
            candidateIds: [],
            promoted: 0,
            inserted: 0,
            updated: 0,
            refreshed: 0,
            unchanged: 0,
            acceptedSemanticChanges: 0
          };
    if (publishIds.length === 0 || belowPublishMinimum) writeJsonAtomic(receiptPath, receipt, boundary);
    const batchReport = buildBatchReport(decided, { asOf }, receipt);
    const observedProviderIds = decided.candidates.flatMap((candidate) =>
      candidate.sourceIdentity.providerCourseId
        ? [candidate.sourceIdentity.providerCourseId]
        : []
    );
    const withdrawal = reconcileWithdrawalState({
      previous: previousState,
      sourceId,
      totalAvailable: discovery.response.count,
      observedProviderIds,
      observedAt: asOf,
      providerHealthy: !belowPublishMinimum,
      completeSnapshot: false
    });
    const withdrawalReceipt = withdrawAcceptedBySourceIdentity({
      catalogPath,
      metadataPath,
      sourceId,
      providerCourseIds: withdrawal.withdrawn,
      withdrawnAt: asOf,
      writeBoundary: boundary
    });
    if (!belowPublishMinimum) writeJsonAtomic(statePath, microsoft ? { ...withdrawal.state, microsoftBatch } : withdrawal.state, boundary);

    const audit = {
      runId,
      sourceId,
      batchId,
      requestUrl: discovery.requestUrl,
      sourceMode: discovery.mode,
      ...(observations ? { observations, sourceRevision: MICROSOFT_REVISION, microsoftBatch } : {}),
      receivedAt: executedAt,
      decidedAt: executedAt,
      actor: policy.actor,
      policyId: policy.policyId,
      policyVersion: policy.policyVersion,
      decisions: decided.candidates.map((candidate) => ({
        candidateId: candidate.candidateId,
        sourceIdentity: candidate.sourceIdentity,
        canonicalSourceUrl: candidate.canonicalSourceUrl,
        discoveredAt: candidate.discoveredAt,
        observedAt: candidate.observedAt,
        sourceRecordDigest:
          candidate.sourceMetadata.sourceRecordDigest ?? null,
        candidateDigest: candidate.machineDecision?.candidateDigest ?? null,
        outcome: candidate.machineDecision?.outcome ?? "quarantine",
        reasons:
          candidate.machineDecision?.reasons ?? candidate.exceptionCodes
      }))
    };
    writeJsonAtomic(auditPath, audit, boundary);

    const productionAfterOperationalWrites =
      assertProductionUnchanged(productionBefore);
    const report = {
      runId,
      sourceId,
      sourceName: microsoft ? "Microsoft Learn licensed source repository" : academy ? "data.europa academy official export" : "MIT Learn / MIT OpenCourseWare",
      ...(microsoft ? { sourceRevision: MICROSOFT_REVISION, microsoftBatch } : {}),
      sourceMode: discovery.mode,
      sourceAccess:
        discovery.mode === "snapshot"
          ? "offline snapshot"
          : microsoft ? "public CC BY 4.0 repository metadata, isolated opt-in" : "live access explicitly enabled after external authorization",
      requestUrl: discovery.requestUrl,
      executedAt,
      asOf,
      sourcePaused: belowPublishMinimum,
      ...(belowPublishMinimum ? { reason: academy ? "below_academy_exact_publish_count" : "below_microsoft_publish_minimum" } : {}),
      sourceTotalAvailable: discovery.response.count,
      discovered: discovery.response.results.length,
      normalized: batchReport.normalized,
      valid: batchReport.reviewReady,
      quarantined: batchReport.quarantined,
      isolatedPublished: receipt.promoted,
      isolatedInserted: receipt.inserted,
      isolatedUpdated: receipt.updated,
      isolatedRefreshed: receipt.refreshed,
      isolatedUnchanged: receipt.unchanged,
      confirmedWithdrawals: withdrawalReceipt.changed,
      withdrawalCapability: microsoft ? "bounded_allowlist_not_complete" : "incomplete_partial_page_only",
      categories: categoryCounts(decided),
      exceptionCounts: batchReport.exceptionCounts,
      policy: {
        actor: policy.actor,
        id: policy.policyId,
        version: policy.policyVersion
      },
      operatingLimits: {
        records: academy ? ACADEMY_COUNT : limit,
        requests: microsoft ? Math.min(limit, microsoftExactCount, MICROSOFT_AVAILABLE_PILOT_PATHS) * 2 * MICROSOFT_MAX_ATTEMPTS : discovery.mode === "live" ? 1 : 0,
        maxAttempts: microsoft ? MICROSOFT_MAX_ATTEMPTS : 3,
        requestTimeoutMs: microsoft ? MICROSOFT_REQUEST_TIMEOUT_MS : 10_000,
        withdrawalConfirmationsRequired: 2,
        retainedImmutableRuns: MAX_RETAINED_RUNS
      },
      attemptsUsed: discovery.attempts,
      ...(microsoft ? { requestsUsed: discovery.attempts } : {}),
      humanReviews: 0,
      productionTargetsChanged: false,
      productionDigests: productionAfterOperationalWrites,
      activation: "isolated_only_live_disabled_by_default",
      permissionStatus,
      permissionBlocker: (microsoft || academy) ? "Production activation and attribution rendering require independent review." :
        "MIT Learn API/offering terms have not been reconciled for this exact listing-metadata use. Anonymous HTTP access is not treated as permission.",
      lifecycleLimitation: (microsoft || academy) ? "A fixed allowlist cannot prove retirement. Unavailable or missing records cannot withdraw an accepted course." :
        "The bounded offset=0 page is not a complete snapshot and cannot confirm withdrawals. Per-ID refresh or authorized snapshot coverage remains unimplemented.",
      decisionGradeManifestChanged: false,
      seoOutputsChanged: false
    };
    writeJsonAtomic(reportPath, report, boundary);
    if (evidenceOutput) writeJsonAtomic(evidenceOutput, report, boundary);
    writeJsonAtomic(
      latestPath,
      {
        runId,
        runDirectory: relative(workspace, runDirectory),
        report: relative(workspace, reportPath),
        audit: relative(workspace, auditPath),
        candidates: relative(workspace, stagingPath),
        receipt: relative(workspace, receiptPath),
        sourcePaused: belowPublishMinimum
      },
      boundary
    );
    pruneRunHistory(runsDirectory, boundary);
    assertProductionUnchanged(productionBefore);
    return report;
  } finally {
    closeSync(lock);
    boundary.assertWritable(lockPath);
    if (existsSync(lockPath)) rmSync(lockPath);
  }
};

run()
  .then((report) => console.log(JSON.stringify(report, null, 2)))
  .catch((error) => {
    console.error(
      `[run:authorized-ingestion] ${
        error instanceof Error ? error.message : String(error)
      }`
    );
    process.exit(1);
  });
