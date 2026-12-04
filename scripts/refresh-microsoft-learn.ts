import { readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

import { getArgument } from "./lib/cli-args";
import { refreshAcceptedMicrosoftRecords } from "./lib/microsoft-learn-refresh";
import { readMicrosoftBatch } from "./lib/microsoft-learn-source";

const CHILD_BYTES = 4 * 1024 * 1024;
const inside = (root: string, path: string) => {
  const part = relative(root, path);
  return part.length > 0 && part !== ".." && !part.startsWith("../") &&
    !part.startsWith("..\\") && !isAbsolute(part);
};
const readInside = (workspace: string, name: string) => {
  const path = realpathSync(resolve(workspace, name));
  const stats = statSync(path);
  if (!inside(workspace, path) || !stats.isFile() || stats.size > CHILD_BYTES) {
    throw new Error("Refresh input must be a bounded file inside the isolated workspace.");
  }
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
};

const run = async () => {
  if (process.env.SKILLMVP_MS_LEARN_GITHUB_REFRESH_AUTHORIZED !== "1" || !process.argv.includes("--live")) {
    throw new Error("Microsoft Learn accepted-ID refresh requires explicit isolated live opt-in.");
  }
  const supplied = getArgument("--workspace", { required: true })!;
  const staging = realpathSync(resolve("data/staging"));
  const workspace = realpathSync(resolve(supplied));
  if (!inside(staging, workspace)) throw new Error("Refresh requires a child of data/staging.");
  const prior = getArgument("--previous");
  const batch = readMicrosoftBatch(getArgument("--microsoft-batch", { required: process.argv.includes("--microsoft-batch") }));
  const report = await refreshAcceptedMicrosoftRecords({
    batch,
    rawCatalog: readInside(workspace, "accepted/courses.json"),
    rawMetadata: readInside(workspace, "accepted/course-source-metadata.json"),
    previous: prior ? readInside(workspace, prior) : undefined
  });
  // This checker never writes catalog data, even if it verifies withdrawal.
  console.log(JSON.stringify(report, null, 2));
};

run().catch((error: unknown) => {
  console.error("[refresh:microsoft-learn]", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
