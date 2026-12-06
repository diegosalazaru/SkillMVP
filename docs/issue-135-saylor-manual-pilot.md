# Saylor University manual staging pilot (#135)

Observed 2026-12-06. This is a fixed evidence fixture, not a catalog change, source connector, crawler, refresh, or authority to promote. It uses the existing manual-candidate contract and has no machine policy or recorded human approvals.

| Native ID | Exact public course URL | Course-specific verification |
| --- | --- | --- |
| CS105 | [Introduction to Python](https://learn.saylor.org/course/cs105) | [Syllabus](https://learn.saylor.org/mod/page/view.php?id=94217): 41 hours estimated for an average learner; full access, final exam and non-credit completion certificate cost nothing. The course targets learners with little/no programming experience. An account and enrollment are needed for assessments and progress. |
| BUS402 | [Project Management](https://learn.saylor.org/course/bus402) | [Syllabus](https://learn.saylor.org/mod/page/view.php?id=84751): 52 hours estimated; free enrollment, materials and non-credit certificate path, with an online-proctored final exam. The optional credit pathway is separate and not modeled. No provider level label is asserted. |

Both certificates require at least 70% on the relevant final exam. Both CTAs link to the public provider course rather than an enrollment/login endpoint. The estimates remain in provenance; exact duration, primary taught language, rating, and review count remain unknown.

Course and syllabus footers apply [CC BY 3.0 Unported](https://creativecommons.org/licenses/by/3.0/) to Saylor-authored content unless otherwise indicated, excluding final exams and third-party material. The applicable [Terms of Use](https://www.saylor.org/TermsOfUse) require compliance with the license for the exact content. The provider's general [open-content guidance](https://www.saylor.org/OpenContent) does not replace the exact course notices. The fixture derives listing facts only and retains creator, original course and syllabus URLs, license/version, and change notice. It does not reproduce source prose, assessments, marks, images, or third-party assets. No scraping, account use, paid credit claim, or provider endorsement is implied.

## Offline check and release boundary

Run `corepack pnpm check:ingestion-foundation`. The standing regression stages [the exact fixture](issue-135-saylor-manual-pilot.json) and validates it as of observation, not as fresh evidence later. It checks deterministic replay, identity/provenance and free-pricing constraints, and quarantine on missing price, stale evidence, source mismatch or duplicate identity. Results are 2 review-ready, 0 quarantined for the original fixture, and 0 promoted. No provider requests occur in the test.

A future release requires fresh exact official evidence, explicit independent review/promotion, and a separate fail-closed public provider adapter and attribution treatment. It must distinguish the free non-credit course certificate from optional academic credit without claiming professional certification, verify actual public rendering and outbound links, and preserve the decision-grade and index boundaries. This pilot does not modify accepted files, runtime, manifests, SEO, the authorized-source runner, or schedules.
