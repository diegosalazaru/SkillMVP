import { closeSync, constants, fstatSync, openSync, readSync } from "node:fs";

import catalog from "../data/normalized/courses.json";
import metadata from "../data/normalized/course-source-metadata.json";
import { reportAcademyRefresh } from "./lib/data-europa-academy-refresh";

const readEvidence = (path: string) => {
  let fd: number;
  try {
    fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
  try {
    const facts = fstatSync(fd);
    if (!facts.isFile() || facts.size > 16_384) throw new Error("Expected a bounded Academy evidence file.");
    const body = Buffer.alloc(16_385);
    let used = 0;
    while (used < body.length) {
      const n = readSync(fd, body, used, body.length - used, null);
      if (!n) break;
      used += n;
    }
    if (used > 16_384) throw new Error("Academy evidence file exceeds byte limit.");
    if (!used) return undefined;
    return JSON.parse(body.toString("utf8",0,used)) as unknown;
  } finally { closeSync(fd); }
};

try {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== "--evidence" || args[1].startsWith("--")) {
    throw new Error("Use --evidence <bounded capture file>; this reporter does not fetch or write data.");
  }
  console.log(JSON.stringify(reportAcademyRefresh({catalog,metadata,evidence:readEvidence(args[1])}),null,2));
} catch (error) {
  console.error("[refresh:data-europa-academy]", error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
