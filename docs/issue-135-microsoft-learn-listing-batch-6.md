# Microsoft Learn listing-only batch 6 (#135, #136)

This changes the bounded selector for isolated validation only. The accepted
catalog, decision-grade manifest, sitemap, source permissions, schedules,
publication and withdrawal policy stay unchanged. All 20 exact entries are
required before a run may add any of them to an isolated copy.

Eight paths support Data Analysis (Fabric, SQL, and interpreting data). Twelve focus on Cloud Computing (Azure and Fabric platforms, databases, and pipelines). The registry binds
the exact slugs and UIDs to the reviewed MicrosoftDocs/learn revision
`78abb8f2a6376c3d3448acb24722bf3800a77420` and the existing [listing-only
license and scope](issue-135-microsoft-learn-github-pilot.md). No source body,
third-party material, images, certificate guarantees, or lab/exam pricing is
added. Retries, count thresholds and validation stay unchanged.

## Guarded validation

Use a fresh ignored workspace and explicitly authorized live ingress:

```bash
SKILLMVP_MS_LEARN_GITHUB_PILOT_AUTHORIZED=1 corepack pnpm run:authorized-ingestion -- \
  --source microsoft-learn-github --microsoft-batch batch-6 --live --limit 20 \
  --workspace data/staging/issue-135-microsoft-learn-batch-6
```

Record hashes of the three protected files before and after each run. Expect
20 eligible, 20 inserts on the first run, zero inserts or factual updates on
the replay, and zero production writes on both. Partial availability must
pause rather than promote. The existing ceiling is 80 attempts. A separate
independent review and release are required before these can become public.
