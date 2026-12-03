# Microsoft Learn listing-only canary (#135, #136)

This proposal publishes a fixed snapshot for review, not a production source
writer or schedule. It requires a separate independent release review. It adds
22 authorized, currently available Microsoft Learn repository paths without
changing any of the original 23 catalog and metadata rows. The visible catalog
would grow from 21 to 43; the two historical source-blocked rows stay blocked.
No monetization, ranking, templates, search indexing, or decision-grade
eligibility changes. Training is free; no certification exam, unsupported
duration or unknown credentials are implied.

## Source and batch evidence

- Source: [Microsoft-owned repository at the verified pin](https://github.com/MicrosoftDocs/learn/tree/78abb8f2a6376c3d3448acb24722bf3800a77420)
  and its [CC BY 4.0 license](https://github.com/MicrosoftDocs/learn/blob/78abb8f2a6376c3d3448acb24722bf3800a77420/LICENSE).
  No Entra, Impact or scraping. Each accepted detail carries source, original
  notices, license and field-normalization credit without implying endorsement.
- Isolated UTC run `2026-12-03T22-37-18-969Z-94973c54-245e-4c1f-9505-bc38fcf4bae0`:
  22 valid of 22, zero quarantine, 22 inserts. Audit SHA-256
  `38b987ce3fcf1d0a87dc8467be1e617ccb25a18b65ae1bbc700ce80e363f0e40`.
- Repeat `2026-12-03T22-37-48-689Z-f879e229-6dc2-443f-ab4a-cada60e3ddd7`:
  22 valid, zero inserts or factual updates, 22 evidence refreshes. Audit
  SHA-256 `aa6b9706b25af88fe93399d491d9ada09afdc018a4c3231dbb8734e7abd7607a`.
  No per-course human approvals were fabricated; durable per-record source
  digests, policy receipts and native source identities are in the accepted metadata.
- Read-only v2 refresh on 2026-12-03, 22:38:26–22:39:08 UTC: 22 unchanged,
  direct canonical routes, identical pinned license and notices, no withdrawal
  or write. Receipt SHA-256
  `890916b856fcb0274fbc4412da1d999b0c5ab90c21b2455c6e77b8aa8c9aa46a`.
- Reviewed byte hashes of this snapshot: catalog
  `7b7ffb3d0a200b50bb22687ca028c5629cb207a2f449db45ea1a2765d94b881c`;
  source metadata `59b2d01a3aebd18ec5ad8ce0e2114c17af513643e2f7338934acd160694516e3`.
  The final base was fast-forwarded from the exact isolated-run base only by the
  reviewed count-independent ingestion foundation test (#150); no app/data
  bytes changed in that base transition.

Available skill buckets in the batch: AI (5), cloud (5), cybersecurity (6),
Python (3), accessibility (1), data science (1), and source control (1).
Singleton buckets do not by themselves offer a two-course choice.
Listings support normal factual Compare. The separately approved ten
decision-grade pairs and 20 gated generated templates stay unchanged.

## Release, rollback and upkeep

The disposable check verified Search resolves Python, the Python skill and
all 22 attributed details render, the new-only and mixed basic Compare pairs
render, the existing curated Microsoft detail is unchanged, and the historical
blocked route returns 404. The existing sitemap remains exactly 30 URLs; all
new details and new-only skill hubs are `noindex, follow`, while mixed skills
retain their original indexing. No public activation is claimed by this draft.

Review the release and rollback together. A local rollback removed only
these 22 IDs, proved precisely the original record sets remained, and restored
the original catalog and metadata bytes. If no intervening catalog commit
exists, revert the snapshot commit. If catalog work intervenes, remove only
the two-file delta by accepted course ID and source identity, preserve the
other rows, and re-run publication/SEO/ingestion checks and the public
request-path smoke tests.

The release operator should run the existing
[accepted-ID refresh runbook](issue-135-microsoft-learn-github-pilot.md) against
fresh isolated copies less than 24 hours before release, after a known upstream
change/outage, and during weekly manual review while this snapshot is active.
Do not install a schedule or auto-apply the receipt. Hold changes when a
record cannot be confirmed; use reviewed changed facts and fresh evidence or
a documented rollback where needed. A single absence, timeout, redirect or
404 is not withdrawal. Route genuinely corroborated retirement for an
explicitly reviewed listing removal, not a deletion based on omission.
Keep monitored retirement handling and long-lived production lifecycle work
open under #135; this bounded snapshot does not complete it.
