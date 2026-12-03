# Microsoft Learn licensed-source pilot (isolated)

The adapter in this draft implements the bounded GitHub source route for #135 and #136. It does not use the Microsoft Learn Catalog API, Entra, third-party credentials, or the MIT connector. No production catalog, SEO, decision-grade manifest, affiliate links, or schedule changes are included.

## Permission and facts

Microsoft publishes the relevant authored files in [MicrosoftDocs/learn](https://github.com/MicrosoftDocs/learn/tree/78abb8f2a6376c3d3448acb24722bf3800a77420) under the pinned [CC BY 4.0 license](https://github.com/MicrosoftDocs/learn/blob/78abb8f2a6376c3d3448acb24722bf3800a77420/LICENSE). The pinned [ThirdPartyNotices](https://github.com/MicrosoftDocs/learn/blob/78abb8f2a6376c3d3448acb24722bf3800a77420/ThirdPartyNotices) distinguishes docs/content from code samples and excludes trademarks.

The adapter keeps a source UID, title, level, canonical outbound link, source commit, license and per-record digest. It does not retain YAML bodies or reuse course prose, assets, branding, code samples or third-party materials. Attribution identifies Microsoft, the pinned source file, license and normalization. No affiliation or endorsement is implied. The [Microsoft FAQ](https://learn.microsoft.com/en-us/training/support/faq) was verified on 2026-12-03 for free self-paced training only. This does not include certification exams or separately billed services. Unknown duration, spoken language, and certificate eligibility stay unknown.

## Run

```bash
SKILLMVP_MS_LEARN_GITHUB_PILOT_AUTHORIZED=1 corepack pnpm run:authorized-ingestion -- \
  --source microsoft-learn-github --live --limit 25 \
  --workspace data/staging/issue-135-ms-repro
```

This uses the versioned machine policy, existing validator and shared isolated atomic writer. The allowlist has 22 paths at an immutable commit. Requests use four concurrent slots, an 88-attempt total ceiling, up to two attempts per file read or canonical HEAD, and a 12-second timeout per request. No redirects are followed; inaccessible, hidden, explicitly retired, or unsupported records cannot be promoted. The YAML projection recognizes a conservative subset of first-party scalar/level layouts; unsupported layouts are quarantined. Fewer than 20 eligible candidates stop isolated promotion. The offline CI gate uses mock transport.

## Development evidence and review boundary

The development checkout used the exact upstream pin and isolated command above twice. On 2026-12-03 at 22:05:57 UTC, the run discovered 22, validated all 22, and inserted 22 into an isolated copy with 0 quarantine, 0 human reviews, and 48 requests. At 22:06:30 UTC it reported 22 valid, 0 new inserts, 0 factual updates, and 22 evidence refreshes with 44 requests. Buckets were AI (5), cloud (5), cybersecurity (6), Python (3), accessibility (1), data science (1), and source control (1). Single listings do not make useful comparison categories. The disposable development preview returned HTTP 200 on the Python skill, a new detail, and a Compare URL with two new IDs; it was not a production deployment.

During publication the cloud checkout disappeared, so this draft reconstructs the development implementation from command records. The above evidence is development evidence, not proof on this exact commit: an exact-commit replay and independent review remain required. Protected SHA-256 values in both development runs were unchanged:

- Accepted production catalog: `6c55373c37d991f15db84d82cfc7d24b54a0ec9b86584ae3be49280a8c277358`
- Production source metadata: `c0d5f34ec070fef9bef833540eb9492945ef60b6dfa259ddea5d9e6c1a352382`
- Decision-grade manifest: `a829b5050bece3e0a522994760fb45307d85e588c8ca9f789491da78230a8247`

## Before publication

No job runs on a timer. The allowlist and revision are fixed for the reproducible pilot. A missing file, single 404, redirect, throttled request, or outage does not confirm withdrawal. Review a bounded accepted-ID refresh, an upstream revision/retirement strategy, public attribution and rollback before ongoing activation.

In a new disposable preview from the exact reviewed commit, verify a new skill's real options, a course detail's facts and attribution, the direct provider link, and selecting two options in Compare. Keep SEO and decision-grade admission distinct; do not generate thin URLs or activate monetization from this pilot.


## First public-catalog release checklist

- **Attribution:** Validate every proposed public record before activation. Its detail must credit Microsoft and contributors with the commit-pinned source and original notices, identify [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and the field selection/normalization, and imply no endorsement. Confirm under [section 3 of the license](https://creativecommons.org/licenses/by/4.0/legalcode.en#s3) that users can reach the credit from every surface that reuses the fields. Missing or mismatched attribution remains a release blocker, not a reason to broaden the renderer.
- **Refresh:** Check the authoritative revision and current availability for all accepted IDs. Rerun against a controlled update to verify that stable IDs receive changed facts without duplicates. Do not equate timeouts, redirects, single 404s or an incomplete snapshot with retirement; keep the run or record safely paused as appropriate.
- **Canary and rollback:** Review the exact public delta, record the prior accepted data and its digests, and test that it can be restored. Activate a small coherent canary first; monitor canonical provider URLs, unexpected changed/unavailable records and rollback triggers before broadening it.
- **Coverage and approval:** Verify visible new skill choices, course details, credit and direct URLs, basic Compare, and the unchanged SEO/decision-grade boundaries. After an independent release review and an explicitly activated source machine policy, routine valid records need no per-course approvals. Neither this rendering change nor the fixed-pin pilot activates publication, ongoing schedules, or monetization.


## Bounded accepted-ID refresh evidence (read-only)

Use a fresh isolated pilot workspace that already contains accepted catalog
and source-metadata copies. The refresh checker never mutates its inputs,
accepted data, production files, or schedules. Save its JSON receipt inside
the workspace if a later purpose needs corroboration.

```bash
workspace=data/staging/issue-135-ms-repro
SKILLMVP_MS_LEARN_GITHUB_REFRESH_AUTHORIZED=1 corepack pnpm exec tsx \
  scripts/refresh-microsoft-learn.ts --live --workspace "$workspace"
```

The checker validates <=22 unique already-accepted IDs with exact title
citation and attribution, resolves one immutable current `MicrosoftDocs/learn`
main revision, and verifies that the two reviewed license/notice documents
match their Git blob identifiers. It then fetches only those pinned path
files and checks their exact canonical provider URLs without following
redirects. Limits are four parallel slots, the existing adapter's 12-second per-request timeout, <=88 path/HEAD attempts plus three source/notice reads, no secrets.

An active same-UID title or level update is a fact-change report, never a
direct writer. Missing source files, body formats we cannot interpret, UID
substitutions, hidden flags, redirects, timeouts, and HTTP failures are not
withdrawal evidence. For an explicit dated retirement marker in upstream
path metadata, exact 404/410 provider corroboration on consecutive UTC
days can produce a `withdrawal_verified` receipt. The previous day's retained
receipt may be supplied by name relative to the workspace with `--previous`.
A same-day repeat, an intervening ambiguous observation, or mere absence
cannot complete that check. The receipt records the start and completion of
network verification in UTC. If the run spans midnight or the clock reverses,
it fails closed without a receipt; start a fresh run. Version 1 receipts lack
this guard and are not accepted as prior evidence. The classifier's withdrawal shape is verified
with offline controlled inputs, not with a claim of any live retired
course in this sample. Review the preceding machine receipt's origin before
using it to inform a real withdrawal.

No records are published or withdrawn by this report. Further reviewed
release work needs explicit listing-versus-SEO separation, a canary
snapshot and rollback, and durable accepted state/withdrawal handling for
any ongoing production automation. A data-only commit would currently
expand the sitemap and canonical indexable pages, so it is not a suitable
way to activate a listing-only canary.
