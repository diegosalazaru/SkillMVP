# data.europa academy read-only refresh (#135)

This checker reads only the four exact published IDs from the independently
reviewed [fixed Academy snapshot](issue-135-data-europa-academy-listing-snapshot.md),
with its exact accepted batch generation and verified source/credit. Its
stdout is a report, never a promotion or withdrawal receipt. The reviewer
must explicitly update the supported batch generation if a future separately
reviewed snapshot replaces it. No schedule, network action by the reporter,
accepted writes, new lifecycle automation, or Microsoft policy change.

## Manual operating procedure

Use a private temporary directory and separately opt in to an official-source
capture. It has the existing endpoint/size/request limits; the extra mode wraps
the same in-process collection with actual start and completion timestamps. Its
output is operational evidence from this invocation, not signed source
authentication. The original `--live` alone still emits the exact date-only v1
shape for isolated intake and applies the same reviewed level gate as before.

```bash
workspace=$(mktemp -d)
# Explicit approved read-only observation; no automatic retry.
timeout 90s python3 scripts/collect-data-europa-academy.py --live --refresh-evidence > "$workspace/evidence.json"
node --import tsx scripts/refresh-data-europa-academy.ts --evidence "$workspace/evidence.json"
```

Check the collector exit code before interpreting the report. An empty or
missing input produces indeterminate results for the cohort. Stale,
future-dated, over-90-second, reversed-clock, cross-UTC-day, wrong-schema,
duplicate-ID or contradictory-canonical evidence fails closed with no report.
Report within 15 minutes on the capture's UTC day. The checker reads at most
16 KiB from one regular file and has no network or data-writing path.

A complete capture can show provider-backed title, level or lesson-count
drift only when the exact same native ID and canonical URL are verified.
Changed rights/free-access evidence or missing observations make the report
indeterminate; a document hash change is not itself proof of a license change.
Only a complete unchanged check sets the narrow readiness flag for human
review, not publication authority. A missing row/page, export outage, redirect,
delay or transient error does not establish retirement. Investigate separately;
do not infer withdrawal or automatically apply the output.

## Offline verification

```bash
python3 scripts/check-data-europa-academy-collector.py
node --import tsx scripts/check-data-europa-academy-refresh.ts
```

Fixtures exercise real cohort metadata, missing evidence, drift, wrong
cohorts, stale/future/cross-date timing, provenance, source notices, stdout-only
CLI and exact protected hashes. The byte-identical historical #156 v1 capture
(`3b718ad890aca2c728a248aa7718118c14b9e508134817ff3a958e25f2a76271`)
was rejected as current evidence. A synthetic timing envelope proved the CLI
happy path offline; it supplies no new sub-day or live freshness proof.
The canonical 69 audited / 67 visible records, 2 historical 404s, manifest,
and 30-URL sitemap stayed unchanged. No live source call was made in this step.
