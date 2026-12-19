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

## Separate public-surface mechanism (no publication)

The initial public-surface mechanism used a narrow guard for the same two IDs only. It refuses to map incomplete or duplicated records, mismatched origins and inconsistent review/evidence dates, machine decisions, inconsistent pricing, or altered license/credit. Its documented source, enrollment and non-credit certificate wording remains distinct from optional credit. The standalone indexing gate also recognizes raw Saylor origin markers if the credit is absent, and excludes those course pages from the sitemap. No course is promoted by the mechanism, and it does not change the existing decision-grade manifest or criteria.

The publication-boundary check uses an in-memory synthetic reviewed fixture and renders the exact detail disclosure; it never creates an approval or writes to the accepted catalog. Before a separate release, verify live public evidence again and verify the Compare display below using isolated accepted-file copies. A listed Saylor path must show verified free access instead of treating absent decision-grade options as unknown pricing. Do not satisfy that check by adding Saylor to decision-grade pairs or modifying generic comparison readiness.

## Compare display-only follow-up

For the exact Saylor marker from the separate attribution guard, generic Compare shows the verified free course and non-credit certificate, exact enrollment/exam conditions, and official syllabus. In a mixed pair the other course retains its exact or qualified price, observation date, and checkout/region caveats; unverified pricing remains assigned only to the unverified option. No structured price is created for Saylor and the decision-grade gate is untouched. Before promoting any actual records, repeat the isolated end-to-end rendering and fresh official-source checks. This change only addresses the Compare copy blocker; it does not promote or authorize the release.

## Separate two-record scope extension (staging only)

The original CS105 and BUS402 live listings and their rules are unchanged. The [manual extension fixture](issue-135-saylor-manual-extension.json) adds only the following exact candidate fixtures, with no accepted records or recorded approvals:

- [CS205 Building with Artificial Intelligence](https://learn.saylor.org/course/cs205) belongs in AI. Its [syllabus](https://learn.saylor.org/mod/page/view.php?id=70297) assumes programming in a modern language and applying libraries, with AI search, machine learning and language-processing topics. This is general applied AI study, not a vendor credential path.
- [PRDV006 Spreadsheets II: Formatting and Functions](https://learn.saylor.org/course/prdv006) belongs in Data Analysis as spreadsheet preparation. Its [syllabus](https://learn.saylor.org/mod/page/view.php?id=82823) builds on spreadsheet basics and covers formulas and multi-sheet summaries; the preceding course is not required. No Excel-only software requirement is inferred.

Direct official course and syllabus URLs returned HTTP 200 on 2026-12-06. Each footer applies CC BY 3.0 Unported for Saylor-authored material, excluding final exams and third-party content. Both offer free full access after account creation and enrollment, with the completion certificate available on scoring at least 70% on the free final. The exact syllabi say the completion certificate displays **4.8 continuing education units (CEUs) for CS205** and **1.1 CEUs for PRDV006**. These CEUs do not establish college credit or professional certification. The [provider FAQ](https://support.saylor.org/hc/en-us/articles/23586212781844-FAQ-General) distinguishes the completion certificate from a separate eligible credit path. The fixture makes no claim about proctoring or professional/college credit and does not infer a normalized level, duration, primary taught language, rating, or review count. Documented fit stays review provenance only.

The existing provider guard, attribution, independent `noindex` admission and generic free-certificate Compare display apply without changing their rules. A separate data release would require fresh exact evidence, explicit review and promotion, and isolated course/skill/Compare verification. There is no bulk permission, crawler, schedule, decision-grade promotion, indexing, affiliate use, or publication in this extension.

## Data topics extension (staging only)

The [separate two-record fixture](issue-135-saylor-manual-data-topics.json) stages [CS250 Python for Data Science](https://learn.saylor.org/course/cs250) and [CS403 Introduction to Modern Database Systems](https://learn.saylor.org/course/cs403). CS250 is an applied data science option rather than another general introduction to Python. CS403 covers relational design and introductory SQL rather than a vendor-specific Transact-SQL path. The exact [CS250 syllabus](https://learn.saylor.org/mod/page/view.php?id=37867) and [CS403 syllabus](https://learn.saylor.org/mod/page/view.php?id=81486) confirm free full access after account creation and enrollment, a free final exam with a passing score of at least 70%, and respective completion-certificate CEUs of 6.7 and 2.9. CEUs do not establish college credit or professional certification.

All four exact URLs returned HTTP 200 on 2026-12-06. CC BY 3.0 Unported applies only to original Saylor material and excludes final exams and third-party material. The fixture records no normalized level, exact duration, taught language or decision-grade fit, and does not change the four published Saylor records. The same attribution and review gates apply; no data is promoted or published by this extension.
