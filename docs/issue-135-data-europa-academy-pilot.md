# data.europa academy isolated source pilot (#135, #136)

This draft validates a second official source independently of Microsoft. It
does not publish live catalog records, activate a production writer, add a
schedule, create any SEO routes, change decision-grade admission, or make
monetization claims.

## Exact permitted listing scope

The [European Union copyright notice](https://data.europa.eu/en/copyright-notice)
applies CC BY 4.0 to EU-owned editorial content unless individually excepted.
This pilot retains only first-party listing facts, with European Union credit,
the original course URL, license/rights links, and notice of normalization.
It does not retain or redistribute lesson titles, bodies, instructional content,
recordings, images, logos, nested archives, or third-party assets. The
[official Academy handbook](https://dataeuropa.gitlab.io/data-provider-manual/academy/)
establishes free access and treats certificated learning paths separately.
Duration, instructional language, and credential remain unknown.

| Native ID | Course | Provider level | Lessons |
| --- | --- | --- | ---: |
| 10702 | Improving open data and metadata quality | Advanced | 6 |
| 10705 | Including data in your communication | Beginner | 10 |
| 10706 | Introducing data visualisation | Beginner | 10 |
| 10707 | Inspiring through data visualisation | Beginner | 8 |

These four paths map to the existing Data Analysis skill: quantitative
communication, visualisation, and data preparation (including
cleaning, quality and metadata context). Lesson counts stay in evidence
metadata, not a duration, certificate, or public comparison claim.

## Reproduce the isolated cycle

Python 3 standard library only. The collector requires explicit `--live` opt-in
before any provider network access. It then reads the exact
[official catalog ZIP](https://data.europa.eu/sites/default/files/csv-export/zip/academy-courses.zip),
rights and free-access documents, and the four fixed direct canonical pages:
seven requests, no redirects, 12-second socket timeout, 128 KiB archive,
32 KiB decoded root CSV, 1 MiB per HTML document, no extraction to disk and no
read of nested members. It checks the fixed parent ID, exact canonical URL,
page/CSV title, reviewed exact level and lesson identity set/count. The Node runner checks the exact
reviewed cohort again and reuses the established isolated candidate policy
and atomic writer. Direct Node live mode is disabled.

```bash
mkdir -p data/staging
workspace=$(mktemp -d data/staging/data-europa-academy.XXXXXX)
python3 scripts/collect-data-europa-academy.py --live > "$workspace/snapshot.json"
node --import tsx scripts/run-authorized-ingestion.ts \
  --source data-europa-academy-export --workspace "$workspace" \
  --input-snapshot "$workspace/snapshot.json"
# Repeat the same offline command on the same UTC day to check idempotency.
python3 scripts/check-data-europa-academy-collector.py
```

A missing/changed identity, mismatch, invalid notice, cap or fetch failure
aborts capture; the pilot does not infer withdrawals from omission or
produce a complete inventory. Do not retry by weakening gates. Preserve
dated audit digests; rerun the collector after a source change.

## Observed isolated evidence, 2026-12-04 UTC (initial implementation)

The first opted-in fresh capture after the review hardening timed out, failed
closed and emitted no snapshot. The initial completed capture remains historical
proof; do not treat it as a new verified refresh. A fresh complete capture on the
hardened command remains a prerequisite to public release.

- 11 official parent export rows; all four selected course pages direct HTTP
  200 with matching parent identity/URL/title and lesson sets/counts.
- Captured factual JSON SHA-256
  `45c2fb8ca9d55d1414853877678235249b19c200851d0c59cd3cf91166ebdb86`.
  CSV SHA-256 `51bc6484c34003791d07c00ab15856de0f77cf537ce968c1ced300aa81c1195b`.
- First isolated run `2026-12-04T02-11-48-622Z-b425bf7b-1c59-4980-a346-78503f0604be`:
  4 eligible, 4 inserts, 0 quarantine, no human decisions.
  Audit SHA-256 `5a7c7c8509496240984d2540af7c5d0e70c1adc9a6f6c7f09ddfedbb21eac167`.
- Repeat `2026-12-04T02-11-49-018Z-d7586a9a-9f2b-4bd1-931d-d26c6f75bea4`:
  4 eligible, 0 inserts/factual changes, 4 evidence refreshes.
  Audit SHA-256 `0221b266e00abdc08c650f457b31b4d184fb0d8815d1a8786c5e16197c66c8bb`.
- Removing exactly the four staged IDs in a disposable copy restored both
  original files byte-for-byte. The canonical catalog, source metadata,
  decision-grade manifest and sitemap code remained byte-identical.
- Python offline collector tests, data/schema, policy/boundary, publication,
  SEO, pricing, analytics, TypeScript and production build checks passed.

Before requesting public release, validate the provider's source-specific
credit renderer and fail-closed noindex/sitemap exclusion, then verify every
detail, Search/Compare entry paths, unchanged decision-grade/monetization
boundaries, fresh source evidence, and rollback in an independently reviewed
release. This pilot does not claim public visibility.
