import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import decisionGradeManifest from "../data/decision-grade-manifest.json";
import sourceMetadata from "../data/normalized/course-source-metadata.json";
import normalizedCatalog from "../data/normalized/courses.json";
import CourseDetailPage from "../app/courses/[courseId]/page";
import { renderToStaticMarkup } from "react-dom/server";
import { SaylorCourseDisclosure } from "../app/courses/[courseId]/SaylorCourseDisclosure";
import saylorFixture from "../docs/issue-135-saylor-manual-pilot.json";
import saylorExtension from "../docs/issue-135-saylor-manual-extension.json";
import saylorDataTopics from "../docs/issue-135-saylor-manual-data-topics.json";
import saylorBus250 from "../docs/issue-135-saylor-manual-bus250.json";
import saylorSeven from "../docs/issue-135-saylor-manual-seven.json";
import saylorFour from "../docs/issue-135-saylor-manual-four.json";
import { CourseSchema } from "../src/lib/schema/course";
import { resolveDrChuckListing, DR_CHUCK_PLATFORM, PY4E_PRICE_LABEL, PY4E_ID } from "../src/lib/dr-chuck-listing";
import { DrChuckCourseDisclosure } from "../app/courses/[courseId]/DrChuckCourseDisclosure";
import py4eFixture from "../docs/issue-135-dr-chuck-manual-pilot.json";
import { getCourseDecisionSummary, getPairDecisionReadiness, getPendingDataRisks, buildComparisonRows } from "../src/lib/decision-support";
import type { Course as RuntimeCourse } from "../src/types/course";
import { resolveSaylorListing } from "../src/lib/saylor-listing";
import { ingestCandidateInput, markCandidatesReviewed } from "./lib/candidate-pipeline";
import { generateMetadata as generateSkillMetadata } from "../app/skills/[skillSlug]/page";
import sitemap from "../app/sitemap";
import { SITE_URL } from "../src/config/siteConfig";
import { courses, isPublishedCourseId } from "../src/lib/catalog-adapter";
import { buildCourseDetailIndexability, isCourseDetailIndexable } from "../src/lib/course-detail-seo";
import { getMicrosoftLearnAttribution } from "../src/lib/microsoft-learn-attribution";
import { canExposeAcademyOrigin, getAcademyAttribution } from "../src/lib/data-europa-academy-attribution";
import {
  ACADEMY_CHANGES, ACADEMY_EXPORT, ACADEMY_LICENSE, ACADEMY_PLATFORM, ACADEMY_POLICY,
  ACADEMY_PROVIDER, ACADEMY_RIGHTS, ACADEMY_SOURCE_ID, academyCourseUrl, isOfficialAcademyUrl
} from "../src/lib/data-europa-academy-source";
import { buildSeoPageMetadata } from "../src/lib/metadata";
import { getAllSeoPages } from "../src/lib/seo/seoPages";
import { getCoursesForSkill, getSkillSummaries } from "../src/lib/skill-catalog";

type PublicationStatus = "published" | "source_blocked";
type SourceMetadata = {
  courseId: string;
  publicationStatus?: PublicationStatus;
  verificationStatus: string;
};

const knownSourceBlockedIds = [
  "data-analytics-essentials-cisco",
  "introduction-cyber-security-nyux-edx"
].sort();
const metadata = sourceMetadata as SourceMetadata[];
const getPublicationStatus = (record: SourceMetadata): PublicationStatus =>
  record.publicationStatus ?? "published";
const sourceBlockedIds = metadata
  .filter((record) => getPublicationStatus(record) === "source_blocked")
  .map((record) => record.courseId)
  .sort();
const sourceBlockedIdSet = new Set(sourceBlockedIds);
const rawCourseIds = (normalizedCatalog as Array<{ id: string }>).map(
  (course) => course.id
);
const runtimeCourseIds = courses.map((course) => course.id);
const sitemapUrls = sitemap().map((entry) => entry.url);

for (const course of courses) {
  assert.equal(
    sitemapUrls.includes(`${SITE_URL}/courses/${course.id}`),
    isCourseDetailIndexable(course.id),
    `${course.id} sitemap admission must follow the independent SEO policy.`
  );
}

for (const skill of getSkillSummaries()) {
  const skillCourses = getCoursesForSkill(skill.slug);
  const eligible = skillCourses.some((course) => isCourseDetailIndexable(course.id));
  const page = generateSkillMetadata({ params: { skillSlug: skill.slug } });
  assert.equal(sitemapUrls.includes(`${SITE_URL}/skills/${skill.slug}`), eligible);
  assert.deepEqual(page.robots, eligible ? undefined : { index: false, follow: true });
}

assert.deepEqual(
  sourceBlockedIds,
  knownSourceBlockedIds,
  "Both known unavailable legacy offerings must remain explicitly source-blocked."
);
assert.equal(
  courses.length,
  rawCourseIds.length - sourceBlockedIds.length,
  "Runtime course count must derive from the full catalog minus source-blocked records."
);

for (const courseId of sourceBlockedIds) {
  assert.ok(rawCourseIds.includes(courseId), `${courseId} must remain in raw catalog data.`);
  assert.equal(
    metadata.find((record) => record.courseId === courseId)?.verificationStatus,
    "pending",
    `${courseId} must retain its source-verification blocker.`
  );
  assert.ok(
    !runtimeCourseIds.includes(courseId),
    `${courseId} must be absent from the runtime catalog.`
  );
  assert.equal(
    isPublishedCourseId(courseId),
    false,
    `${courseId} must be rejected by persisted selection validation.`
  );
  assert.ok(
    !sitemapUrls.includes(`${SITE_URL}/courses/${courseId}`),
    `${courseId} must be absent from the sitemap.`
  );
  assert.throws(
    () => CourseDetailPage({ params: { courseId } }),
    (error: unknown) =>
      error instanceof Error &&
      (error as Error & { digest?: string }).digest === "NEXT_NOT_FOUND",
    `${courseId} must use the deliberate Next.js 404 path.`
  );
}

assert.ok(
  decisionGradeManifest.approvedCourseIds.every(
    (courseId) => !sourceBlockedIdSet.has(courseId)
  ),
  "Source-blocked records must not be approved for decision-grade pairs."
);
assert.ok(
  decisionGradeManifest.readinessPairs
    .flat()
    .every((courseId) => runtimeCourseIds.includes(courseId)),
  "Every approved readiness pair must resolve through the published runtime catalog."
);

const generatedSeoPages = getAllSeoPages();
assert.equal(
  generatedSeoPages.length,
  20,
  "The existing 20 generated SEO templates must remain available."
);
for (const page of generatedSeoPages) {
  assert.ok(
    page.courseIds.every((courseId) => !sourceBlockedIdSet.has(courseId)),
    `${page.slug} must not reference a source-blocked course.`
  );
  const robots = buildSeoPageMetadata(page).robots;
  assert.equal(
    typeof robots === "object" ? robots?.index : undefined,
    false,
    `${page.slug} must remain noindex.`
  );
  assert.equal(
    typeof robots === "object" ? robots?.follow : undefined,
    true,
    `${page.slug} must remain follow.`
  );
}

const adapterSource = readFileSync(resolve("src/lib/catalog-adapter.ts"), "utf8");
assert.doesNotMatch(
  adapterSource,
  /data-analytics-essentials-cisco|introduction-cyber-security-nyux-edx/i,
  "The publication boundary must remain provider-neutral."
);


const sourceRevision = "78abb8f2a6376c3d3448acb24722bf3800a77420";
const fixtureCourse = {
  id: "microsoft-learn-licensed-fixture",
  platform: "Microsoft Learn",
  externalUrl: "https://learn.microsoft.com/en-us/training/paths/get-started-with-python-fundamentals/"
};
const pinnedBase = "https://github.com/MicrosoftDocs/learn/blob/" + sourceRevision;
const pinnedSource = pinnedBase + "/learn-pr/paths/get-started-with-python-fundamentals/index.yml";
const fixtureDate = "2026-12-03";
const attributionFixture = {
  courseId: fixtureCourse.id,
  sourceUrl: fixtureCourse.externalUrl,
  sourceType: "official_provider_repository",
  verificationStatus: "partially_verified",
  publicationStatus: "published",
  lastVerifiedAt: fixtureDate,
  verifiedFields: { title: true },
  notes: "Disposable licensed source test fixture",
  sourceRevision,
  sourceRecordDigest: "a".repeat(64),
  fieldEvidence: [{ field: "title", sourceUrl: pinnedSource, observedAt: fixtureDate }],
  machineDecision: {
    actor: "skillmvp:source-ready-policy", policyId: "microsoft-learn-github-listing",
    policyVersion: "1.0.0", decidedAt: fixtureDate + "T12:00:00.000Z",
    candidateDigest: "b".repeat(64), outcome: "publish", reasons: ["licensed fixture"]
  },
  ingestion: {
    batchId: "synthetic-attribution", platform: "Microsoft Learn", provider: "Microsoft",
    sourceIdentity: { sourceId: "microsoft-learn-github", providerCourseId: "learn.fixture" },
    discoveredAt: fixtureDate, observedAt: fixtureDate,
    availability: { status: "current", evidenceUrls: [fixtureCourse.externalUrl], observedAt: fixtureDate }
  },
  attribution: {
    creator: "Microsoft", sourceUrl: pinnedSource, license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    changes: "Selected and normalized factual learning path fields."
  }
};
assert.deepEqual(getMicrosoftLearnAttribution(fixtureCourse, attributionFixture), {
  ...attributionFixture.attribution,
  creator: "Microsoft and contributors",
  noticesUrl: pinnedBase + "/ThirdPartyNotices"
});
const curatedMicrosoftId = "data-analytics-microsoft-learn";
const curatedMicrosoftMetadata = sourceMetadata.find(({ courseId }) => courseId === curatedMicrosoftId);
assert.ok(curatedMicrosoftMetadata);
const fixtureIndexability = buildCourseDetailIndexability([
  attributionFixture,
  { ...attributionFixture, courseId: "source-marker-only", machineDecision: undefined },
  { ...attributionFixture, courseId: "policy-marker-only", ingestion: undefined },
  {
    courseId: "other-machine-source",
    ingestion: { sourceIdentity: { sourceId: "other-source" } },
    machineDecision: { policyId: "other-source-policy" }
  },
  curatedMicrosoftMetadata
]);
assert.equal(fixtureIndexability(fixtureCourse.id), false);
assert.equal(fixtureIndexability("source-marker-only"), false);
assert.equal(fixtureIndexability("policy-marker-only"), false);
assert.equal(fixtureIndexability("other-machine-source"), true);
assert.equal(fixtureIndexability(curatedMicrosoftId), true);
assert.ok(sitemapUrls.includes(`${SITE_URL}/courses/${curatedMicrosoftId}`));
const curatedMicrosoft = courses.find(({ id }) => id === curatedMicrosoftId);
assert.ok(curatedMicrosoft);
const fixturesWithSkills = [
  { ...curatedMicrosoft, id: fixtureCourse.id, skillTags: ["machine-only-skill", "mixed-skill"] },
  { ...curatedMicrosoft, skillTags: ["mixed-skill"] }
];
assert.deepEqual(getSkillSummaries(fixturesWithSkills).map(({ slug }) => slug), ["machine-only-skill", "mixed-skill"]);
assert.deepEqual(
  getSkillSummaries(fixturesWithSkills.filter(({ id }) => fixtureIndexability(id))).map(({ slug }) => slug),
  ["mixed-skill"]
);

assert.equal(getMicrosoftLearnAttribution(fixtureCourse, undefined), null);
assert.equal(getMicrosoftLearnAttribution({ ...fixtureCourse, platform: "Coursera" }, attributionFixture), null);
for (const invalid of [
  { courseId: "other-course" },
  { publicationStatus: "source_blocked" },
  { verificationStatus: "pending" },
  { sourceType: "official_provider_api" },
  { sourceRevision: "main" },
  { sourceRecordDigest: "unverified" },
  { fieldEvidence: [] },
  { machineDecision: { ...attributionFixture.machineDecision, outcome: "quarantine" } },
  { ingestion: { ...attributionFixture.ingestion, sourceIdentity: { sourceId: "another-source", providerCourseId: "learn.fixture" } } },
  { attribution: { ...attributionFixture.attribution, sourceUrl: pinnedSource.replace("github.com", "github.com.example.org") } },
  { attribution: { ...attributionFixture.attribution, sourceUrl: pinnedSource.replace("python-fundamentals", "python-programs") } },
  { attribution: { ...attributionFixture.attribution, sourceUrl: pinnedSource.replace(sourceRevision, "main") } },
  { attribution: { ...attributionFixture.attribution, licenseUrl: "https://example.org/" } },
  { attribution: { ...attributionFixture.attribution, changes: "" } }
]) {
  assert.equal(getMicrosoftLearnAttribution(fixtureCourse, { ...attributionFixture, ...invalid }), null);
}

const academyCourse = {
  id: "data-europa-academy-10706", platform: ACADEMY_PLATFORM, externalUrl: academyCourseUrl("10706"),
  title: "Introducing data visualisation", level: "Beginner"
};
const academyHash = "a".repeat(64);
const academyCredit = {
  creator: ACADEMY_PROVIDER, sourceUrl: academyCourse.externalUrl, rightsUrl: ACADEMY_RIGHTS,
  license: "CC BY 4.0", licenseUrl: ACADEMY_LICENSE, changes: ACADEMY_CHANGES
};
const academyMetadata = {
  ...attributionFixture, courseId: academyCourse.id, sourceUrl: academyCourse.externalUrl,
  sourceType: ACADEMY_POLICY.allowedSourceType, sourceRecordDigest: academyHash,
  lessonCount: 10,
  verifiedFields: {title:true, platform:true, sourceUrl:true, level:true, availability:true},
  attribution: academyCredit,
  exportEvidence: {url: ACADEMY_EXPORT, csvSha256: academyHash, zipSha256: academyHash,
    rightsSha256: academyHash, handbookSha256: academyHash},
  machineDecision: { ...attributionFixture.machineDecision, actor: ACADEMY_POLICY.actor,
    policyId: ACADEMY_POLICY.policyId, policyVersion: ACADEMY_POLICY.policyVersion },
  ingestion: { ...attributionFixture.ingestion, platform: ACADEMY_PLATFORM, provider: ACADEMY_PROVIDER,
    sourceIdentity: { sourceId: ACADEMY_SOURCE_ID, providerCourseId: "10706" },
    availability: {status: "current", evidenceUrls:[academyCourse.externalUrl, ACADEMY_EXPORT], observedAt: fixtureDate} },
  fieldEvidence: [{field: "title", sourceUrl: academyCourse.externalUrl, observedAt: fixtureDate}]
};
assert.deepEqual(getAcademyAttribution(academyCourse, academyMetadata), {
  ...academyCredit, creator: "European Union · Publications Office", noticesUrl: ACADEMY_RIGHTS
});
for (const missing of [
  { courseId: "data-europa-academy-10702" }, { publicationStatus: "source_blocked" },
  { verificationStatus: "pending" }, { sourceType: "official_provider_repository" },
  { sourceUrl: academyCourse.externalUrl + "/" }, { sourceRecordDigest: "invalid" },
  { fieldEvidence: [] }, { lessonCount: 8 }, { exportEvidence: undefined },
  { verifiedFields: {...academyMetadata.verifiedFields, title:false} },
  { machineDecision: { ...academyMetadata.machineDecision, outcome: "quarantine" } },
  { ingestion: { ...academyMetadata.ingestion, sourceIdentity: {sourceId: ACADEMY_SOURCE_ID, providerCourseId: "10702"} } },
  { attribution: { ...academyCredit, sourceUrl: academyCourseUrl("10702") } },
  { attribution: { ...academyCredit, licenseUrl: "https://example.org/" } },
  { attribution: { ...academyCredit, rightsUrl: "https://example.org/" } },
  { attribution: { ...academyCredit, changes: "" } }
]) assert.equal(getAcademyAttribution(academyCourse, {...academyMetadata, ...missing}), null);
assert.equal(getAcademyAttribution({...academyCourse, platform:"Microsoft Learn"}, academyMetadata), null);
assert.equal(getAcademyAttribution({...academyCourse, level:"Advanced"}, academyMetadata), null);
assert.equal(getAcademyAttribution({...academyCourse, title:"Unverified title"}, academyMetadata), null);
assert.equal(getAcademyAttribution(academyCourse, null), null);
const academyIndexability = buildCourseDetailIndexability([
  academyMetadata,
  {...academyMetadata, courseId:"only-academy-source", machineDecision:undefined},
  {...academyMetadata, courseId:"only-academy-policy", ingestion:undefined},
  curatedMicrosoftMetadata,
  attributionFixture
]);
for (const id of [academyCourse.id, "only-academy-source", "only-academy-policy", "data-europa-academy-absent", fixtureCourse.id]) {
  assert.equal(academyIndexability(id), false);
}
assert.equal(academyIndexability(curatedMicrosoftId), true);
// Two independent Academy signals must survive wrong label and ordinary ID.
const relabelledAcademy = {...academyCourse, id:"ordinary-relabelled", platform:"Coursera"};
const markerOnlyCourse = {...relabelledAcademy, externalUrl:"https://www.coursera.org/learn/example"};
const sourceOnly = [{ingestion: {sourceIdentity: {sourceId:ACADEMY_SOURCE_ID}}}];
assert.equal(canExposeAcademyOrigin(markerOnlyCourse, sourceOnly), false);
assert.equal(canExposeAcademyOrigin(relabelledAcademy, []), false);
assert.equal(canExposeAcademyOrigin(markerOnlyCourse, [{machineDecision: {policyId:ACADEMY_POLICY.policyId}}]), false);
assert.equal(canExposeAcademyOrigin(academyCourse, [academyMetadata]), true);
assert.equal(canExposeAcademyOrigin(academyCourse, [academyMetadata, academyMetadata]), false);
assert.equal(canExposeAcademyOrigin(markerOnlyCourse, []), true);
for (const url of ["https://data.europa.eu.example.org/en/academy/introducing-data-visualisation",
  "https://data.europa.eu@evil.example/en/academy/introducing-data-visualisation",
  "https://data.europa.eu/en/copyright-notice", "https://data.europa.eu/en/academy-news/example"]) {
  assert.equal(isOfficialAcademyUrl(url), false);
  assert.equal(canExposeAcademyOrigin({...markerOnlyCourse,externalUrl:url}, []), true);
}
assert.equal(isOfficialAcademyUrl(relabelledAcademy.externalUrl), true);
assert.equal(isOfficialAcademyUrl("https://data.europa.eu/en/academy"), true);
const formerlyIndexable = buildCourseDetailIndexability(
  [{courseId:markerOnlyCourse.id, ...sourceOnly[0]}],
  [{id:"url-only-academy", platform:"Coursera",url:relabelledAcademy.externalUrl},
    {id:"unrelated-eu", platform:"Coursera",url:"https://data.europa.eu/en/copyright-notice"}]
);
assert.equal(formerlyIndexable(markerOnlyCourse.id), false);
assert.equal(formerlyIndexable("url-only-academy"), false);
assert.equal(formerlyIndexable("unrelated-eu"), true);
for (const item of courses.filter(({platform}) => platform === ACADEMY_PLATFORM)) {
  assert.equal(isCourseDetailIndexable(item.id), false);
  assert.ok(!decisionGradeManifest.approvedCourseIds.some((id) => id === item.id));
  assert.ok(!decisionGradeManifest.readinessPairs.some((pair) => pair.some((id) => id === item.id)));
}

const saylorReviewed = [saylorFixture, saylorExtension, saylorDataTopics, saylorBus250, saylorSeven, saylorFour].flatMap((fixture) => {
  const saylorDate = fixture.receivedAt.slice(0, 10);
  const reviewed = markCandidatesReviewed(ingestCandidateInput(fixture), {
    asOf: saylorDate,
    reviewedAt: saylorDate,
    candidateIds: fixture.candidates.map(({candidateId}) => candidateId),
    note: "Synthetic policy regression only; not a publication decision."
  });
  return reviewed.candidates.map((record) => ({record, batchId: reviewed.batchId}));
});
assert.equal(saylorReviewed.length, 18, "Only the eighteen scoped origins are in the synthetic proof.");
assert.equal(new Set(saylorReviewed.map(({record}) => record.proposedCourseId)).size, 18);
for (const {record, batchId} of saylorReviewed) {
  const course = CourseSchema.parse(record.course);
  const proof = {
    ...record.sourceMetadata,
    ingestionCandidateId: record.candidateId,
    humanReview: record.humanReview,
    pricingEvidence: record.pricingEvidence,
    fieldEvidence: record.fieldEvidence,
    ingestion: {
      batchId,
      sourceIdentity: record.sourceIdentity,
      platform: record.platform,
      provider: record.provider,
      discoveredAt: record.discoveredAt,
      observedAt: record.observedAt,
      availability: record.availability
    }
  };
  const credit = resolveSaylorListing(course, [course], [proof]);
  assert.ok(credit);
  const html = renderToStaticMarkup(SaylorCourseDisclosure({listing: credit}));
  assert.match(html, /Saylor University/);
  assert.match(html, /CC BY 3\.0 Unported/);
  assert.match(html, /non-credit course certificate/);
  assert.match(html, /Create an account and enroll/);
  assert.match(html, /70%/);
  assert.ok(html.includes('href="' + course.url + '"'));
  assert.ok(html.includes('href="' + credit.syllabusUrl + '"'));
  assert.ok(html.includes('href="' + credit.licenseUrl + '"'));
  assert.ok(html.includes('href="' + credit.noticesUrl + '"'));
  const isBus250 = course.id === "saylor-university-bus250";
  const requiresProctoredDisclosure = isBus250 || course.id.endsWith("bus402") || course.id.endsWith("bus204");
  assert.equal(html.includes("online-proctored final exam"), requiresProctoredDisclosure);
  assert.equal(html.includes("optional college-credit pathway"), requiresProctoredDisclosure);
  const alternateUrl = isBus250 ? course.url.replace("?section=0", "?section=1") : course.url + "?section=0";
  assert.equal(resolveSaylorListing({...course, url: alternateUrl}, [course], [proof]), false);
  assert.equal(resolveSaylorListing(course, [course], [{...proof, sourceUrl: alternateUrl}]), false);
  assert.equal(resolveSaylorListing({...course, durationHours: isBus250 ? null : 46}, [course], [proof]), false);
  if (isBus250) {
    assert.equal(course.durationHours, 46);
    assert.equal(resolveSaylorListing({...course, url: new URL(course.url).origin + new URL(course.url).pathname}, [course], [proof]), false);
    const unverifiedDuration = {...proof, verifiedFields: {...proof.verifiedFields, duration: false}};
    assert.equal(resolveSaylorListing(course, [course], [unverifiedDuration]), false);
    const withoutDurationEvidence = {...proof, fieldEvidence: proof.fieldEvidence.filter(({field}) => field !== "duration")};
    assert.equal(resolveSaylorListing(course, [course], [withoutDurationEvidence]), false);
  }
  const expectedUnits = ({
    "saylor-university-bus250": 4.6,
    "saylor-university-cs205": 4.8,
    "saylor-university-prdv006": 1.1,
    "saylor-university-cs250": 6.7,
    "saylor-university-cs403": 2.9,
    "saylor-university-prdv251": 1.5,
    "saylor-university-prdv401": 1.7,
    "saylor-university-prdv402": 1.2,
    "saylor-university-prdv004": 0.5,
    "saylor-university-prdv007": 1,
    "saylor-university-prdv200": 0.9,
    "saylor-university-cs207": 1.9,
    "saylor-university-cs260": 5,
    "saylor-university-cs406": 4.6,
    "saylor-university-prdv420": 1.3,
    "saylor-university-bus204": 4
  } as Record<string, number | undefined>)[course.id];
  if (expectedUnits !== undefined) {
    const certified = `${expectedUnits} continuing education units (CEUs)`;
    assert.ok(credit.access.includes(certified));
    assert.ok(html.includes(certified));
    assert.match(html, /do not establish college credit or professional certification/);
    const ceuEvidence = {continuingEducationUnits: expectedUnits, sourceUrl: credit.syllabusUrl};
    const withoutUnits = {...proof, completionCertificate: undefined};
    const wrongUnits = {...proof, completionCertificate: {...ceuEvidence, continuingEducationUnits: 3}};
    assert.equal(resolveSaylorListing(course, [course], [withoutUnits]), false);
    assert.equal(resolveSaylorListing(course, [course], [wrongUnits]), false);
    const withoutUnitEvidence = {...proof, fieldEvidence: proof.fieldEvidence.filter(({field}) => field !== "continuingEducationUnits")};
    assert.equal(resolveSaylorListing(course, [course], [withoutUnitEvidence]), false);
  } else {
    assert.doesNotMatch(html, /continuing education units/);
  }
  if (saylorFour.candidates.some((entry) => entry.proposedCourseId === course.id)) {
    assert.equal(resolveSaylorListing(course, [course], [{...proof, listingEvidence:undefined}]), false);
    assert.equal(resolveSaylorListing(course, [course], [{...proof, listingEvidence:{observedOn:record.observedAt, course:{url:course.url,httpStatus:403,sha256:"a".repeat(64)}}}]),false);
  }
  if (course.id.endsWith("bus204")) assert.match(html,/may have proctoring charges/);
  if (course.id.endsWith("prdv420")) assert.equal(resolveSaylorListing({...course,url:course.url.replace("?section=0","?section=1")},[course],[proof]),false);
  assert.doesNotMatch(html, /paid certificate/i);
  assert.equal(resolveSaylorListing(course, [course], []), false);
  assert.equal(resolveSaylorListing(course, [course, course], [proof]), false);
  assert.equal(resolveSaylorListing(course, [course], [proof, proof]), false);
  assert.equal(resolveSaylorListing(course, [course], [proof, {...proof, courseId:"ordinary-alias"}]), false);
  assert.equal(resolveSaylorListing(course, [course, {...course, id:"alias", url:new URL(course.url).origin + new URL(course.url).pathname + "/?utm_source=alias"}], [proof]), false);
  for (const changes of [
    { humanReview: undefined },
    { attribution: undefined },
    { courseId: "ordinary-id" },
    { sourceUrl: "https://learn.saylor.org.example/course/cs105" },
    { sourceType: "official_provider_api" },
    { pricingEvidence: [] },
    { publicationStatus: "source_blocked" },
    { verificationStatus: "pending" },
    { verifiedFields: {...proof.verifiedFields, price: false} },
    { ingestion: {...proof.ingestion, sourceIdentity: {...proof.ingestion.sourceIdentity, providerCourseId: "OTHER"}} }
  ]) assert.equal(resolveSaylorListing(course, [course], [{...proof, ...changes}]), false);
  for (const changes of [
    { durationHours: 41 },
    { title: "Another title" },
    { skillSlug:"another-skill" },
    { platform: "Coursera" },
    { priceModel: "paid_once" as const },
    { url: course.url + "/" }
  ]) assert.equal(resolveSaylorListing({...course, ...changes}, [course], [proof]), false);

  const unapproved = {...course, id:"saylor-university-unreviewed", url:"https://learn.saylor.org/course/unreviewed"};
  assert.equal(resolveSaylorListing(unapproved, [unapproved], [{...proof, courseId:unapproved.id, sourceUrl:unapproved.url}]), false);
  const courseAlias = {...course, id:"ordinary-saylor-alias", platform:"Coursera"};
  assert.equal(resolveSaylorListing(courseAlias, [courseAlias], []), false);
  const metadataOnly = {
    courseId: courseAlias.id,
    ingestion: { sourceIdentity: { sourceId: "saylor-university-manual" } }
  };
  const ordinaryCourse = {...courseAlias, url:"https://www.coursera.org/learn/example"};
  assert.equal(resolveSaylorListing(ordinaryCourse, [ordinaryCourse], [metadataOnly]), false);
  assert.equal(resolveSaylorListing(ordinaryCourse, [ordinaryCourse], []), undefined);
  const gate = buildCourseDetailIndexability(
    [metadataOnly],
    [course, {...courseAlias, id: "saylor-url-only"}]
  );
  for (const id of [course.id, courseAlias.id, "saylor-url-only", "saylor-university-unstaged"]) {
    assert.equal(gate(id), false, "Saylor origin exclusion is independent of valid attribution.");
  }
  assert.equal(gate("ordinary-unrelated-id"), true);
}
for (const { id, platform } of courses) {
  if (platform !== "Saylor University") continue;
  assert.ok(!isCourseDetailIndexable(id));
  assert.ok(!decisionGradeManifest.approvedCourseIds.some((item) => item === id));
  assert.ok(!decisionGradeManifest.readinessPairs.some((pair) => pair.some((item) => item === id)));
}

console.log(
  `[check:publication-boundary] PASS — ${rawCourseIds.length} audited records, ${runtimeCourseIds.length} published courses, ${sourceBlockedIds.length} deliberate 404s, ${generatedSeoPages.length} noindex templates, and ${sitemapUrls.length} sitemap URLs verified.`
);

const py4eAsOf = py4eFixture.receivedAt.slice(0,10);
const py4eReviewed = markCandidatesReviewed(ingestCandidateInput(py4eFixture),{
  asOf:py4eAsOf, reviewedAt:py4eAsOf,
  candidateIds:[py4eFixture.candidates[0].candidateId],
  note:"Synthetic guard regression only; not a publication decision."
});
const py4eRecord = py4eReviewed.candidates[0];
const py4eCourse = CourseSchema.parse(py4eRecord.course);
const py4eProof = {
  ...py4eRecord.sourceMetadata,
  ingestionCandidateId:py4eRecord.candidateId,
  humanReview:py4eRecord.humanReview,
  pricingEvidence:py4eRecord.pricingEvidence,
  fieldEvidence:py4eRecord.fieldEvidence,
  ingestion:{
    batchId:py4eReviewed.batchId,
    sourceIdentity:py4eRecord.sourceIdentity,
    platform:py4eRecord.platform,
    provider:py4eRecord.provider,
    discoveredAt:py4eRecord.discoveredAt,
    observedAt:py4eRecord.observedAt,
    availability:py4eRecord.availability
  }
};
const py4eCredit = resolveDrChuckListing(py4eCourse,[py4eCourse],[py4eProof]);
assert.ok(py4eCredit);
const py4eHtml = renderToStaticMarkup(DrChuckCourseDisclosure({listing:py4eCredit}));
assert.match(py4eHtml,/Charles R\. Severance/);
assert.match(py4eHtml,/CC BY 4\.0/);
assert.match(py4eHtml,/Free course access/);
assert.match(py4eHtml,/external certificate offerings are separate/);
assert.match(py4eHtml,/does not imply endorsement/);
for (const href of [py4eCourse.url,py4eCredit.syllabusUrl,py4eCredit.licenseUrl]) assert.ok(py4eHtml.includes('href="'+href+'"'));
assert.equal(resolveDrChuckListing(py4eCourse,[py4eCourse],[]),false);
assert.equal(resolveDrChuckListing(py4eCourse,[py4eCourse,py4eCourse],[py4eProof]),false);
assert.equal(resolveDrChuckListing(py4eCourse,[py4eCourse],[py4eProof,py4eProof]),false);
assert.equal(resolveDrChuckListing(py4eCourse,[py4eCourse,{...py4eCourse,id:"other",url:"https://umsi.py4e.com/"}],[py4eProof]),false);
for (const delta of [
  {humanReview:undefined},{attribution:undefined},{listingEvidence:undefined},{pricingEvidence:[]},
  {publicationStatus:"source_blocked"},{verificationStatus:"pending"},
  {sourceUrl:"https://www.py4e.com.example.org/"},
  {verifiedFields:{...py4eProof.verifiedFields,certificate:true}},
  {ingestion:{...py4eProof.ingestion,sourceIdentity:{sourceId:"dr-chuck-manual",providerCourseId:"PG4E"}}}
]) assert.equal(resolveDrChuckListing(py4eCourse,[py4eCourse],[{...py4eProof,...delta}]),false);
for (const delta of [
  {amount:1}, {normalizedUsdAmount:1}, {currency:"EUR"}, {qualifier:"starting_at"},
  {qualifier:undefined}, {cadence:"month"}, {normalizationBasis:"currency_converted"}
]) assert.equal(resolveDrChuckListing(py4eCourse,[py4eCourse],[{...py4eProof,pricingEvidence:[{...(py4eProof.pricingEvidence[0] as Record<string,unknown>),...delta}]}]),false);
for (const delta of [
  {title:"Another course"},{url:"https://umsi.py4e.com/"},{platform:"Coursera"},
  {certificate:true},{durationHours:25},{skillSlug:"frontend"},{priceAmount:1},
  {id:"dr-chuck-pg4e",url:"https://www.pg4e.com/"}
]) assert.equal(resolveDrChuckListing({...py4eCourse,...delta},[py4eCourse],[py4eProof]),false);
const py4eRelabel = {...py4eCourse,id:"ordinary-py4e-alias",platform:"Coursera"};
assert.equal(resolveDrChuckListing(py4eRelabel,[py4eRelabel],[]),false);
const py4eMetadataOnly = {courseId:"metadata-py4e",ingestion:{sourceIdentity:{sourceId:"dr-chuck-manual"}}};
const py4eUnrelated = {...py4eRelabel,id:"metadata-py4e",url:"https://www.coursera.org/learn/example"};
assert.equal(resolveDrChuckListing(py4eUnrelated,[py4eUnrelated],[py4eMetadataOnly]),false);
assert.equal(resolveDrChuckListing(py4eUnrelated,[py4eUnrelated],[]),undefined);
const py4eIndexability = buildCourseDetailIndexability([py4eMetadataOnly],[py4eCourse,py4eRelabel]);
for (const id of [PY4E_ID,py4eRelabel.id,py4eMetadataOnly.courseId,"dr-chuck-not-approved"]) assert.equal(py4eIndexability(id),false);
assert.equal(py4eIndexability("unrelated"),true);
assert.equal(isPublishedCourseId(PY4E_ID),false,"Canary does not add an accepted course");
assert.ok(!sitemapUrls.includes(SITE_URL+"/courses/"+PY4E_ID));
assert.ok(!decisionGradeManifest.approvedCourseIds.some((id)=>id===PY4E_ID));
const runtimePy4e:RuntimeCourse = {
  ...py4eCourse, platform:DR_CHUCK_PLATFORM, level:"Beginner",skillTags:["python"],
  priceText:PY4E_PRICE_LABEL,durationText:"Duration pending verification",externalUrl:py4eCourse.url,
  drChuckListing:py4eCredit,verifiedFields:py4eProof.verifiedFields
};
assert.ok(getCourseDecisionSummary(runtimePy4e).known.some((line)=>line.includes(PY4E_PRICE_LABEL)));
const pairedSaylor = courses.find(({id})=>id==="saylor-university-cs105");
assert.ok(pairedSaylor);
assert.equal(getPairDecisionReadiness(runtimePy4e,pairedSaylor).pricingReady,false);
assert.equal(getPairDecisionReadiness(runtimePy4e,pairedSaylor).passes,false);
assert.ok(getPendingDataRisks([runtimePy4e,pairedSaylor]).some((line)=>line.includes("Free PY4E course access")));
assert.ok(!getPendingDataRisks([runtimePy4e,pairedSaylor]).some((line)=>line.includes("actionable current amount")));
assert.ok(buildComparisonRows(runtimePy4e,pairedSaylor).some((row)=>row.label==="Training access and pricing"));
console.log("[check:publication-boundary] PY4E synthetic attribution and disclosure PASS; 0 new public courses.");
