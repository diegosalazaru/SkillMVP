# data.europa academy public credit and indexing gate (#135)

This wiring does not publish any Academy course. It consumes the exact
[isolated scope and provenance contract](issue-135-data-europa-academy-pilot.md);
the shared exact native IDs, title, URL, level and count are the same in
ingestion and presentation.

- A listed course must have exactly one published, verified source record
  matching the reviewed native identity, canonical course URL, title and
  level. The accepted export/rights evidence and publish-policy markers are
  required. Missing, mismatched or blocked credit keeps the course out of
  Search, Course Detail, and Compare. This also applies if a mislabeled row
  has neither the provider label nor its normal ID: a known Academy source or
  policy marker, or the exact official Academy URL namespace, is sufficient to
  require full proof. Other EU sections and lookalike domains are not Academy.
- The detail credits the European Union and Publications Office, links the
  exact course, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
  and [the European Union reuse notice](https://data.europa.eu/en/copyright-notice).
  It discloses the factual normalization and does not imply endorsement.
  No original lesson content, media, or credential claim is presented.
- Listing identities and source/policy markers independently exclude Academy
  details from indexing and the sitemap. A mixed skill with eligible curated
  courses stays indexable; an exclusively listing-only skill does not gain
  indexability. The decision-grade manifest and monetization are unaffected.

## Validation

The unchanged baseline is 65 audited / 63 visible, two deliberate HTTP 404s,
30 sitemap URLs, 20 gated generated templates, 10 existing decision-grade
pairs. The canonical catalog, source metadata, decision-grade manifest and
sitemap code remained byte-identical. Full local gates/types/build passed.

A separate disposable build used four synthetic source facts shaped by the
isolated writer (69 audited / 67 visible; exact same sitemap). The negative
runtime control then corrupted one fixture's license link: the row vanished
from its skill and returned 404. Actual server requests verified the home
Search input, indexed mixed Data Analysis listing, attributed/noindex details
for the three remaining fixtures, and the two selected visualisation courses
in ordinary Compare with direct canonical provider links. Search resolver
and suggestions, both historical blockers, indexed curated Microsoft detail,
licensed/noindex Microsoft machine detail and the exact 30-URL sitemap stayed
intact. No browser clicks or fresh provider requests were made in this step.

A separate release still requires a successful fresh bounded Academy source
capture and independent replay/rollback and public route review. No Academy
listing is live until that separate release.
