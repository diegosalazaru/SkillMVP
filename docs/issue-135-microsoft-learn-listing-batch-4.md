# Microsoft Learn listing-only batch 4 (#135, #136)

This draft adds a fourth exact Microsoft Learn cohort for isolated validation only.
It **does not change the accepted catalog** (87 visible, 89 audited at the
development base), activate a production writer or schedule, or extend source
permissions. A separate reviewed snapshot would be required to publish 20
additional paths.

## Scope

20 official self-paced learning paths: eight Cloud Computing, six Data
Analysis, five AI and one Machine Learning. Data paths cover foundations,
analytics readiness and advanced Transact-SQL; AI paths cover fundamentals,
responsible use and evaluation; cloud paths cover deployment, operations,
networking, managed PostgreSQL, governance and hybrid infrastructure. Each exact canonical
URL/UID pair is bound in the [batch registry](../scripts/lib/microsoft-learn-source.ts).
These are ordinary factual comparisons, not new categories, decision-grade
pairs, certifications, exam eligibility/prices, or material reuse beyond the
reviewed factual metadata. Self-paced training is free; certification exams,
third-party product access, Azure services and practical lab costs are not
included claims. Attribution, CC BY 4.0, license/notice and original pinned
source rules are documented in the [pilot](issue-135-microsoft-learn-github-pilot.md).
The approved MicrosoftDocs/learn revision is
`78abb8f2a6376c3d3448acb24722bf3800a77420`. No modules, provider prose, assets,
or logos are imported. Unknown durations, languages and credentials remain
unknown. Existing first three cohorts and their workspaces are unchanged.

## Guarded validation runbook

```bash
workspace=data/staging/issue-135-microsoft-learn-batch-4
SKILLMVP_MS_LEARN_GITHUB_PILOT_AUTHORIZED=1 corepack pnpm run:authorized-ingestion -- \
  --source microsoft-learn-github --microsoft-batch batch-4 --live --limit 20 --workspace "$workspace"
SKILLMVP_MS_LEARN_GITHUB_REFRESH_AUTHORIZED=1 corepack pnpm exec tsx \
  scripts/refresh-microsoft-learn.ts --live --microsoft-batch batch-4 --workspace "$workspace"
```

- Preflight on the exact new head. Save catalog, source metadata and
  decision-grade manifest digests before each isolated operation; compare
  afterwards. Use a new workspace for the initial run. Require exactly 20/20
  eligible, no quarantine or withdrawals, exactly 20 inserts into the isolated
  copies, no protected writes. The next run in the same workspace must have
  zero new inserts/updates (only evidence refresh), then verify the exact
  20 accepted records against one current licensed revision. Preserve and
  compare the run IDs, UTC times, audit hashes and rollback evidence.
- The ingestion budget is 80 attempts (4 workers, two attempts for each
  file and canonical HEAD); accepted refresh adds three license/revision
  reads. Unknown/partial batches never pass. No missing or transient source
  response is a withdrawal. The selector rejects missing/blocked records
  before requests; the refresh never writes. Only exact same-UID dated
  retirement plus canonical HTTP 404/410 on two consecutive UTC days can
  produce a reviewed withdrawal receipt. Different/partial/malformed receipts
  do not corroborate. No automatic application.
- The policy remains listing-only. In a disposable catalog preview check
  search, representative course pages and mixed/exact factual comparisons;
  all added machine details retain `noindex, follow` and visible attribution.
  Assert that the live-base sitemap set, approved pairs, and existing
  unavailable records are unchanged. In a disposable rollback remove only
  those 20 exact UIDs with their provenance and recover the original arrays.
  Do not undo intervening production changes.

Developer gate: run the existing data, ingestion, publication, pricing,
analytics and SEO checks plus TypeScript and build. Review the exact draft,
exact-tree evidence, CI and Vercel before any merge. This mechanism-only draft
is not itself a listing release. An isolated live replay and any production
evidence must be tracked separately and never inferred from passing unit tests.
