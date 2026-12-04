# data.europa academy listing snapshot (#135, #136)

This draft proposes four listing-only courses from a second first-party
source. If independently released, the visible catalog would grow from 63
to 67 (65 to 69 audited). It retains both historical blocked records, all
65 original catalog and source-metadata records in their original order,
and the existing [credit and search exclusion](issue-135-data-europa-academy-public-credit.md).
This is a fixed snapshot, not an activated writer or schedule.

## Fresh source and isolated replay (2026-12-04 UTC)

- One explicit `python3 scripts/collect-data-europa-academy.py --live` from
  merged main at 03:03:02–03:03:46 UTC completed within the documented bounds.
  Eleven official export parents; all four exact canonical pages returned
  direct HTTP 200 and matched parent IDs, title, reviewed level and lesson IDs/count.
  Factual capture SHA-256 `3b718ad890aca2c728a248aa7718118c14b9e508134817ff3a958e25f2a76271`;
  root CSV SHA-256 `51bc6484c34003791d07c00ab15856de0f77cf537ce968c1ced300aa81c1195b`.
- Exact records: 10702 (Advanced, six verified lessons), 10705 (Beginner,
  ten), 10706 (Beginner, ten), 10707 (Beginner, eight). Counts stay in
  provenance; instructional language, duration and credential remain
  unverified. Only first-party listing facts are used.
- Shared policy, first run `2026-12-04T03-05-03-443Z-0b063765-6665-4e28-9d5f-8fa15d78ba28`:
  four valid, four inserts, zero quarantine and zero human decisions.
  Audit SHA-256 `5ca689072f0066d672ca7ff32e1c855ed89b303b4d2546cc69591749023a937b`.
- Repeat `2026-12-04T03-05-03-705Z-fe039389-4b40-4b4f-b9a7-df10a618972c`:
  zero inserts or fact updates, four evidence refreshes. Audit SHA-256
  `ea1cd2a3e5ba2765926f30757eba7d673b6766a478daa9264154c2cbc93c2c9b`.
  Canonical production targets were byte-identical across both isolated runs.
- Proposed immutable catalog SHA-256
  `6334147ad8d52d09858cc4301234e8750040997fe1c717f36c6698b081ece3df`,
  source metadata SHA-256
  `0f0a353c8e8c102d9fdc4bbbaa3d7f73391546d3e01e7fe442a3de359c7e8869`.

## Release and rollback gates

Full local data, ingestion, publication, SEO, pricing, analytics, Python
offline scenarios, TypeScript and production build checks passed in disposable
workspaces. Actual rendered requests verified home Search and its resolver
(16 visible Data Analysis options), the indexable mixed Data Analysis skill,
all four attributed `noindex, follow` detail URLs, direct untracked provider
links, and basic Academy/Coursera Compare for Introducing data visualisation
and Google Data Analytics. Both historical 404s and the exact ordered
30-URL sitemap stayed unchanged. No browser clicks or production release
claimed; no decision-grade, generated-template or affiliate change.

For rollback, remove only these four accepted native IDs from the two
catalog arrays (or revert the isolated snapshot commit if nothing intervened).
Disposable rollback verified the original two files recover byte-for-byte.
Run data, publication and SEO checks again and verify public request paths
after any separately reviewed release/rollback. Refresh before approving stale
or contradicted source evidence; missing feed/page entries alone are not
withdrawal and nothing is automatically applied. See the [bounded collector
runbook](issue-135-data-europa-academy-pilot.md).
