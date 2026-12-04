# Microsoft Learn listing-only batch 2 (#135, #136)

This draft proposes a reviewed fixed snapshot of 20 free Microsoft Learn learning
paths. It would raise the visible catalog from 43 to 63 (65 audited; two historical
source-blocked records retained). Ordinary factual Compare only. It adds no new
taxonomy, indexable routes, decision-grade records/pairs, writer, schedule, or
monetization. It does not complete the ongoing ingestion lifecycle.

## Scope and reproducibility

Same [Microsoft-owned CC BY 4.0 source and pin](issue-135-microsoft-learn-github-pilot.md)
as the [first canary](issue-135-microsoft-learn-listing-canary.md). The exact
20-path registry binds each canonical path to its provider-native UID and applies
existing hidden, retirement, canonical-200, attribution, pricing, and machine
policy requirements. No provider prose/assets, certificate, duration, or
endorsement claims. Of 22 preflighted paths, two were held for taxonomy fit:
`create-modify-script-use-windows-powershell` and
`create-manage-background-jobs-scheduled-windows-powershell`. Neither is
misclassified or counted as a failure. The exact proposed release is all 20 or
none; the existing first-batch default is unchanged.

This batch adds Accessibility (3), AI (4), Data Analysis (7), Source Control
(3), Cloud Computing (1), Frontend (1), and Project Management (1). The last is
specifically Azure DevOps continuous planning and stakeholder collaboration,
not general project-management training. Data Analysis includes analytics
preparation, governance, and consumption in Fabric. The separate Azure path
teaches cloud data-engineering workloads.

```bash
workspace=data/staging/issue-135-ms-listing-batch-2
SKILLMVP_MS_LEARN_GITHUB_PILOT_AUTHORIZED=1 corepack pnpm run:authorized-ingestion -- \
  --source microsoft-learn-github --microsoft-batch batch-2 --live --limit 20 --workspace "$workspace"
SKILLMVP_MS_LEARN_GITHUB_REFRESH_AUTHORIZED=1 corepack pnpm exec tsx \
  scripts/refresh-microsoft-learn.ts --live --microsoft-batch batch-2 --workspace "$workspace"
```

Name batches separately; keep their workspaces and preceding receipts separate.
With the combined catalog, `canary` targets only the original 22 and `batch-2`
only the exact added 20. An absent, blocked, or mismatched member aborts batch-2
before provider requests and without a ready/withdrawal receipt. The refresh also
rejects a prior receipt from a different accepted set. The cap remains 22 per invocation; the new batch has an 80-attempt path
budget plus the refresh's three revision/license/notice reads. A receipt is
read-only and never applies changes or withdrawals. Use the existing fresh
pre-release and manual upkeep/rollback rules in the canary runbook.

## Isolated release evidence (2026-12-04 UTC)

- First run `2026-12-04T00-37-01-274Z-cd504f5d-09c0-4df7-927d-9c5e26175144`:
  20/20 eligible, 20 inserts, 0 quarantine, 0 human reviews, 48 requests.
  Audit SHA-256 `ef53f6cfd742b5542d22b9174d57ab8afbc9391dc9f88748d4eb17aeb3478646`.
- Repeat `2026-12-04T00-38-32-614Z-da2bc69f-a6e0-4719-ab62-dd312fb0889a`:
  20/20 eligible, zero inserts/updates, 20 evidence refreshes, 44 requests.
  Audit SHA-256 `0e5576e79acb72e06360cdb52c0ea04b2e20e31a340d2f14f15b1e2ab9a3c308`.
- Read-only accepted-ID refresh at 00:39:47–00:41:01 UTC against licensed current
  revision `1a68692441e6d870b84734fa7953823a8e23fb7c`: 20 exact canonical HTTP
  200 responses and 20 unchanged identities/facts; unchanged accepted input bytes.
  Receipt SHA-256 `c56652c083eeacb0c2003e8043d7e3a746084dbbd2e76df76dee3f3b064d7c58`.
- Snapshot SHA-256: catalog `343a49b915cf8eb240ff85e9f4a833ccd700b8faa789e021140270e08b66bc41`;
  metadata `aa23a4e4b65ebf1b52b1d53bfa5ed82a906f1ebd9811b66f921f847ac6851013`.
  Both original 45-record arrays are preserved exactly as records and in order.
- Disposable Next production build and actual request paths: Search resolver
  and suggestions, Source Control/Accessibility/Data Analysis listings, all 20
  attributed `noindex, follow` details, exact new-only and mixed Compare pairs,
  both historical 404s, exact 30-URL sitemap. No browser clicks or production
  activation claimed. The 15 decision-grade courses, 10 pairs and 20 gated
  templates remain untouched.
- Disposable rollback dropped only these 20 IDs and restored both original files
  byte-for-byte. If intervening work exists, remove only this batch by accepted
  course/native identity; keep original rows, and re-run publication/SEO/ingestion
  checks. Absence or a transient error alone never authorizes removal.
