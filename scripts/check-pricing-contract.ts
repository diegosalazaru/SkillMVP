import assert from "node:assert/strict";

import { courses, formatPriceText } from "../src/lib/catalog-adapter";
import {
  buildComparisonRows,
  formatPricingOption,
  formatCoursePricing,
  formatSourcePricingAmount,
  getActionablePricingOptions,
  getDistinctPricingAction,
  getAcademyTrainingAccess,
  getMicrosoftTrainingAccess,
  getListedTrainingAccess,
  isExactPricePending,
  getCourseDecisionSummary,
  getCourseSnapshot,
  getPairDecisionReadiness,
  getPendingDataRisks,
  getVerifyBeforeEnrollingItems,
  type PricingOption,
  type ComparisonRow
} from "../src/lib/decision-support";
import { trackOutboundCourseClick } from "../src/lib/outbound-tracking";
import { isActionablePricingOption } from "../src/lib/pricing-contract";
import { CourseSchema, type Course as NormalizedCourse } from "../src/lib/schema/course";
import type { Course } from "../src/types/course";
import normalizedCatalog from "../data/normalized/courses.json";
import sourceMetadata from "../data/normalized/course-source-metadata.json";
import { resolveMicrosoftTrainingAccess, MICROSOFT_TRAINING_LABEL } from "../src/lib/microsoft-training-access";
import { AcceptedSourceMetadataSchema } from "../src/lib/schema/candidate";

type RawPricingOption = Omit<PricingOption, "qualifier"> & {
  qualifier?: PricingOption["qualifier"];
};

const exactPaidOption: RawPricingOption = {
  id: "exact-monthly",
  model: "subscription",
  amount: 39.99,
  currency: "USD",
  normalizedUsdAmount: 39.99,
  cadence: "month",
  scope: "Certificate access",
  normalizationBasis: "provider_published_usd",
  actionUrl: "https://example.com/checkout",
  evidenceUrls: ["https://example.com/pricing"],
  observedAt: "2026-08-28",
  referenceMarket: "United States",
  accessContext: "public_provider_page",
  conditions: "Final taxes and checkout terms may vary."
};

const makeNormalizedCourse = (pricingOption: RawPricingOption) => ({
  id: `fixture-${pricingOption.id}`,
  platform: "Fixture provider",
  title: "Pricing fixture",
  url: "https://example.com/course",
  skillSlug: "fixture",
  level: "beginner" as const,
  durationHours: null,
  language: "English",
  priceModel: pricingOption.model === "free" ? ("free" as const) : ("subscription" as const),
  priceAmount: pricingOption.amount,
  currency: pricingOption.currency,
  priceInterval: pricingOption.cadence === "month" ? ("month" as const) : null,
  rating: null,
  reviewCount: null,
  certificate: pricingOption.model === "free" ? false : true,
  lastUpdatedAt: null,
  shortDescription: null,
  syllabusBullets: [],
  prerequisitesBullets: [],
  offeringType: "course" as const,
  workload: null,
  toolsTechnologies: [],
  practicalWorkBullets: [],
  credential: null,
  costModel: {
    type: pricingOption.model === "free" ? ("free" as const) : ("subscription" as const),
    text: pricingOption.model === "free" ? "Free access" : "Subscription access"
  },
  pricingOptions: [pricingOption],
  source: "manual" as const
});

const parseOption = (rawOption: RawPricingOption) => {
  const parsed = CourseSchema.parse(makeNormalizedCourse(rawOption));
  return { course: parsed, option: parsed.pricingOptions[0] };
};

const makeRuntimeCourse = (
  normalized: NormalizedCourse,
  option: PricingOption,
  id: string
): Course => ({
  id,
  title: normalized.title,
  platform: "Coursera",
  skillTags: [normalized.skillSlug],
  level: "Beginner",
  priceModel: normalized.priceModel,
  priceAmount: normalized.priceAmount,
  currency: normalized.currency,
  priceInterval: normalized.priceInterval,
  priceText: formatPriceText(normalized),
  durationHours: normalized.durationHours,
  durationText: "Workload pending verification",
  rating: null,
  reviewCount: null,
  language: normalized.language,
  certificate: normalized.certificate,
  shortDescription: normalized.shortDescription,
  syllabusBullets: normalized.syllabusBullets,
  prerequisitesBullets: normalized.prerequisitesBullets,
  offeringType: normalized.offeringType,
  workload: normalized.workload,
  toolsTechnologies: normalized.toolsTechnologies,
  practicalWorkBullets: normalized.practicalWorkBullets,
  credential: normalized.credential,
  costModel: normalized.costModel,
  pricingOptions: [option],
  externalUrl: normalized.url,
  verifiedFields: {
    platform: true,
    price: true,
    pricingOptions: true,
    offeringType: true,
    costModel: true,
    language: true,
    level: true
  }
});

const exact = parseOption(exactPaidOption);
assert.equal(exact.option.qualifier, "exact", "existing options must default to exact");
assert.equal(
  formatPricingOption(exact.option),
  "$39.99/month — Certificate access"
);
assert.equal(
  formatPriceText(exact.course),
  "Program subscription: $39.99/month — Certificate access"
);

const exactCourse = makeRuntimeCourse(exact.course, exact.option, "exact-course");
assert.equal(getActionablePricingOptions(exactCourse).length, 1);

// A compact pricing CTA must not duplicate the provider link or discard pricing facts.
const duplicateOption = { ...exact.option, actionUrl: "https://EXAMPLE.com:443/course" };
const duplicateCourse = { ...exactCourse, pricingOptions: [duplicateOption] };
assert.equal(getDistinctPricingAction(duplicateCourse), null);
assert.equal(getActionablePricingOptions(duplicateCourse).length, 1);
const distinctOption = { ...exact.option, id: "distinct", actionUrl: "https://example.com/course?tab=pricing" };
const twoPaths = { ...exactCourse, pricingOptions: [duplicateOption, distinctOption] };
assert.equal(getDistinctPricingAction(twoPaths), distinctOption);
assert.equal(getDistinctPricingAction({ ...twoPaths, verifiedFields: { ...twoPaths.verifiedFields, price: false } }), null);
assert.equal(getDistinctPricingAction({ ...twoPaths, verifiedFields: { ...twoPaths.verifiedFields, pricingOptions: false } }), null);
for (const actionUrl of [
  "https://example.com/course#price", "https://example.com/Course", "https://example.com/course/"
]) {
  const option = { ...exact.option, actionUrl };
  assert.equal(getDistinctPricingAction({ ...exactCourse, pricingOptions: [option] }), option);
}
for (const id of ["google-data-analytics-google", "google-cybersecurity-google", "google-project-management-google", "google-advanced-data-analytics-google"]) {
  const course = courses.find(item => item.id === id);
  assert.ok(course, id);
  assert.equal(getDistinctPricingAction(course)?.actionUrl, "https://www.coursera.org/courseraplus", id);
}
for (const id of ["introduction-project-management-edx-adelaidex", "azure-architecture-services-microsoft-learn", "data-analytics-microsoft-learn"]) {
  const course = courses.find(item => item.id === id);
  assert.ok(course, id);
  assert.equal(getDistinctPricingAction(course), null, id);
  assert.ok(getActionablePricingOptions(course).length > 0, id);
}
const google = courses.find(course => course.id === "google-data-analytics-google");
assert.ok(google);
const googlePricingAction = getDistinctPricingAction(google);
assert.equal(googlePricingAction?.actionUrl, "https://www.coursera.org/courseraplus");

// Exercise the actual console-only tracker, not a real external navigation.
const consoleInfo = console.info;
const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
const logged: unknown[][] = [];
try {
  Object.defineProperty(globalThis, "window", { configurable: true, value: {} });
  console.info = (...args: unknown[]) => { logged.push(args); };
  for (const source of ["card", "detail", "compare"] as const) {
    trackOutboundCourseClick(google, source, { kind: "pricing", destinationUrl: googlePricingAction!.actionUrl });
    assert.equal(logged.at(-1)?.[0], "[outbound-course-click]");
    const event = logged.at(-1)?.[1] as { occurredAt: string };
    assert.ok(Number.isFinite(Date.parse(event.occurredAt)));
    assert.deepEqual(event, {
      eventName: "outbound_course_click", source, courseId: google.id,
      courseTitle: google.title, platform: google.platform, actionKind: "pricing",
      externalUrl: googlePricingAction!.actionUrl, trackingMode: "local_console_only",
      occurredAt: event.occurredAt
    });
  }
  trackOutboundCourseClick(google, "detail");
  const providerEvent = logged.at(-1)?.[1] as { actionKind: string; externalUrl: string };
  assert.equal(providerEvent.actionKind, "provider");
  assert.equal(providerEvent.externalUrl, google.externalUrl);
} finally {
  console.info = consoleInfo;
  if (windowDescriptor) Object.defineProperty(globalThis, "window", windowDescriptor);
  else Reflect.deleteProperty(globalThis, "window");
}
assert.match(getCourseDecisionSummary(exactCourse).known.join(" "), /\$39\.99\/month/);
assert.equal(
  buildComparisonRows(exactCourse, { ...exactCourse, id: "exact-course-2" })[0]?.status,
  "Same",
  "existing exact-price Same behavior must remain unchanged"
);

const starting = parseOption({
  ...exactPaidOption,
  id: "starting-monthly",
  scope: "Premium Career",
  qualifier: "starting_at"
});
assert.equal(
  formatPricingOption(starting.option),
  "Starting at $39.99/month — Premium Career"
);
assert.equal(
  formatPriceText(starting.course),
  "Program subscription: Starting at $39.99/month — Premium Career"
);
assert.equal(formatSourcePricingAmount(starting.option), "Starting at 39.99 USD");

const startingCourse = makeRuntimeCourse(
  starting.course,
  starting.option,
  "starting-course"
);
assert.equal(getActionablePricingOptions(startingCourse).length, 1);
assert.match(
  getCourseDecisionSummary(startingCourse).known.join(" "),
  /Starting at \$39\.99\/month/
);
assert.match(
  getCourseSnapshot(startingCourse).pricing.join(" "),
  /Starting at \$39\.99\/month/
);
assert.equal(
  buildComparisonRows(startingCourse, exactCourse)[0]?.status,
  "Insufficient data",
  "a starting-at amount must not establish exact-price sameness or difference"
);

const free = parseOption({
  ...exactPaidOption,
  id: "official-free",
  model: "free",
  amount: 0,
  normalizedUsdAmount: 0,
  cadence: "other",
  scope: "Microsoft Learn training",
  referenceMarket: null,
  conditions: "Access remains subject to provider availability."
});
assert.equal(formatPricingOption(free.option), "Free — Microsoft Learn training");
assert.equal(formatSourcePricingAmount(free.option), "Free ($0 USD)");
assert.equal(formatPriceText(free.course), "Free — Microsoft Learn training");

const freeCourse = makeRuntimeCourse(free.course, free.option, "free-course");
assert.equal(getActionablePricingOptions(freeCourse).length, 1);
assert.equal(isActionablePricingOption(free.option), true);

const invalidZeroPaid = CourseSchema.safeParse(
  makeNormalizedCourse({
    ...exactPaidOption,
    id: "invalid-zero-paid",
    amount: 0,
    normalizedUsdAmount: 0
  })
);
assert.equal(invalidZeroPaid.success, false, "zero paid pricing must fail the schema");

const invalidQualifiedFree = CourseSchema.safeParse(
  makeNormalizedCourse({
    ...exactPaidOption,
    id: "invalid-qualified-free",
    model: "free",
    amount: 0,
    normalizedUsdAmount: 0,
    cadence: "other",
    qualifier: "starting_at"
  })
);
assert.equal(
  invalidQualifiedFree.success,
  false,
  "free pricing must not carry a starting-at qualifier"
);

// Listing-only access is display evidence, not a structured price or decision-grade gate.
const saylorAccess = "Create an account and enroll for full access. Earn the free non-credit course certificate by scoring at least 70% on the final exam.";
const saylorCourse: Course = {
  ...freeCourse,
  id: "saylor-university-cs105",
  title: "Introduction to Python",
  platform: "Saylor University",
  priceText: "Free course and non-credit certificate",
  certificate: true,
  offeringType: null,
  credential: null,
  costModel: null,
  pricingOptions: [],
  saylorListing: {
    creator: "Saylor University",
    sourceUrl: "https://learn.saylor.org/course/cs105",
    syllabusUrl: "https://learn.saylor.org/mod/page/view.php?id=94217",
    noticesUrl: "https://www.saylor.org/TermsOfUse",
    license: "CC BY 3.0 Unported",
    licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
    changes: "Selected listing facts.",
    access: saylorAccess
  }
};
const saylorOther = {
  ...saylorCourse, id: "saylor-university-bus402", title: "Project Management"
};
assert.deepEqual(getActionablePricingOptions(saylorCourse), []);
assert.equal(getPairDecisionReadiness(saylorCourse, exactCourse).pricingReady, false);
assert.equal(getPairDecisionReadiness(saylorCourse, saylorOther).passes, false);
assert.deepEqual(getCourseSnapshot(saylorCourse).pricing, [saylorCourse.priceText, saylorAccess]);
assert.match(getCourseSnapshot(saylorCourse).credential, /Non-credit course certificate/);
assert.match(getVerifyBeforeEnrollingItems(saylorCourse).join(" "), /enroll.*70%/);
assert.doesNotMatch(getVerifyBeforeEnrollingItems(saylorCourse).join(" "), /checkout|subscription|payment/);
const twoSaylorRisks = getPendingDataRisks([saylorCourse, saylorOther]).join(" ");
assert.match(twoSaylorRisks, /Free non-credit access for Introduction to Python/);
assert.match(twoSaylorRisks, /Free non-credit access for Project Management/);
assert.doesNotMatch(twoSaylorRisks, /checkout|pricing.*not verified/i);
assert.match(getPendingDataRisks([saylorCourse, exactCourse]).join(" "), /other course’s pricing was checked 2026-08-28; region, taxes/);
assert.match(getVerifyBeforeEnrollingItems(exactCourse).join(" "), /final checkout amount/);
const unverifiedCourse: Course = {...exactCourse, title:"Unverified course", priceModel:"unknown", priceAmount:null, pricingOptions:[]};
assert.match(getPendingDataRisks([saylorCourse, unverifiedCourse]).join(" "), /not verified for Unverified course/);
const sameSaylor = buildComparisonRows(saylorCourse, saylorOther)[0];
assert.equal(sameSaylor?.status, "Same");
assert.match(sameSaylor?.interpretation ?? "", /enrollment and exam requirements separately/);
const mixedPrices = buildComparisonRows(saylorCourse, exactCourse)[0];
assert.equal(mixedPrices?.status, "Different");
assert.match(mixedPrices?.right ?? "", /Certificate access/);
assert.equal(buildComparisonRows(saylorCourse, startingCourse)[0]?.status, "Insufficient data");

const academyCourses = courses.filter(({platform}) => platform === "data.europa academy");
assert.equal(academyCourses.length, 4);
for (const academy of academyCourses) {
  const access = getAcademyTrainingAccess(academy);
  assert.ok(access);
  assert.match(access.label, /Free access to Academy training materials/);
  assert.match(access.note, /Certificate and exam terms are not verified/);
  assert.deepEqual(getActionablePricingOptions(academy), []);
  assert.equal(getPairDecisionReadiness(academy, exactCourse).pricingReady, false);
  assert.deepEqual(getCourseSnapshot(academy).pricing, [access.label, access.note]);
  assert.match(getCourseDecisionSummary(academy).known.join(" "), /Free access to Academy training materials/);
  assert.match(getVerifyBeforeEnrollingItems(academy).join(" "), /separate certificate or exam terms/);
  assert.doesNotMatch(getVerifyBeforeEnrollingItems(academy).join(" "), /checkout|subscription/);
  const mixed = buildComparisonRows(academy, exactCourse)[0];
  assert.equal(mixed.label, "Training access and pricing");
  assert.equal(mixed.left, access.label);
  assert.equal(mixed.status, "Insufficient data");
  assert.match(mixed.right, /Certificate access/);
  assert.match(mixed.interpretation, /comparable certificate or exam costs are not established/);
  assert.match(getPendingDataRisks([academy, exactCourse]).join(" "), /other course’s pricing was checked 2026-08-28; region, taxes/);
  const unknownRisks = getPendingDataRisks([academy, unverifiedCourse]).join(" ");
  assert.match(unknownRisks, /not verified for Unverified course/);
  assert.doesNotMatch(unknownRisks, /access path is not verified for one or both/);
  assert.equal(buildComparisonRows(academy, academy)[0].status, "Insufficient data");
  assert.equal(buildComparisonRows(academy, saylorCourse)[0].status, "Insufficient data");
  assert.equal(getAcademyTrainingAccess({...academy, externalUrl:"https://example.test/academy"}), null);
  assert.equal(getAcademyTrainingAccess({...academy, verifiedFields:{...academy.verifiedFields, price:false}}), null);
  assert.equal(getAcademyTrainingAccess({...academy, verifiedFields:{...academy.verifiedFields, pricingOptions:false}}), null);
  assert.equal(getAcademyTrainingAccess({...academy, priceAmount:null}), null);
  assert.equal(getAcademyTrainingAccess({...academy, certificate:true}), null);
  assert.equal(getAcademyTrainingAccess({...academy, pricingOptions:[exactPaidOption as PricingOption]}), null);
}
assert.equal(getAcademyTrainingAccess(saylorCourse), null);
assert.equal(getAcademyTrainingAccess({...startingCourse, title:"Synthetic qualified DataCamp path"}), null);


// All published listing-only Microsoft Learn paths must retain the exact attested scope,
// without turning source metadata into a structured offer or a decision-grade price.
const listedMicrosoft = CourseSchema.array().parse(normalizedCatalog).filter(course =>
  course.platform === "Microsoft Learn" && course.priceModel === "free" && course.pricingOptions.length === 0);
assert.ok(listedMicrosoft.length >= 2);
for (const raw of listedMicrosoft) {
  const rows = sourceMetadata.filter(row => row.courseId === raw.id);
  const marker = resolveMicrosoftTrainingAccess(raw, rows);
  assert.ok(marker, raw.id);
  const course = courses.find(item => item.id === raw.id);
  assert.ok(course, raw.id);
  assert.deepEqual(getMicrosoftTrainingAccess(course), marker);
  assert.equal(course.priceText, MICROSOFT_TRAINING_LABEL);
  assert.deepEqual(getActionablePricingOptions(course), []);
  assert.equal(getPairDecisionReadiness(course, exactCourse).pricingReady, false);
  assert.equal(getDistinctPricingAction(course), null);
  assert.deepEqual(getCourseSnapshot(course).pricing, [marker.label, marker.note]);
  assert.match(getCourseDecisionSummary(course).known.join(" "), /Free Microsoft Learn self-paced training/);
  assert.match(getVerifyBeforeEnrollingItems(course).join(" "), /separate certification exam or billed service costs/);
}
const ms = courses.find(course => course.id === "microsoft-learn-3f5f11233fbfc3ff62dc9ed1");
const ms2 = courses.find(course => course.id === "microsoft-learn-5ca0a8476f955aa8d51931b7");
assert.ok(ms && ms2);
for (const right of [exactCourse, ms2]) {
  const row: ComparisonRow = buildComparisonRows(ms, right)[0];
  assert.equal(row.label, "Training access and pricing");
  assert.equal(row.status, "Insufficient data");
  assert.equal(row.left, MICROSOFT_TRAINING_LABEL);
  assert.match(row.interpretation, /comparable credential, exam or paid-service costs are not established/);
}
const msRisks = getPendingDataRisks([ms, ms2]).join(" ");
assert.match(msRisks, /certification exams and separately billed services are excluded/);
assert.doesNotMatch(msRisks, /checkout|access path is not verified/);
const paidRisks = getPendingDataRisks([ms, exactCourse]).join(" ");
assert.match(paidRisks, /other course’s pricing was checked/);
assert.doesNotMatch(paidRisks, /access path is not verified/);

const rawMs = listedMicrosoft.find(course => course.id === ms.id);
assert.ok(rawMs);
const rawMsRows = sourceMetadata.filter(row => row.courseId === ms.id);
const msMeta = AcceptedSourceMetadataSchema.parse(rawMsRows[0]);
assert.equal(resolveMicrosoftTrainingAccess(rawMs, []), null);
assert.equal(resolveMicrosoftTrainingAccess(rawMs, [...rawMsRows, ...rawMsRows]), null);
assert.equal(resolveMicrosoftTrainingAccess(rawMs, [{...msMeta, sourceRevision:"0".repeat(40)}]), null);
assert.equal(resolveMicrosoftTrainingAccess(rawMs, [{...msMeta, sourceUrl:"https://example.test/course"}]), null);
assert.equal(resolveMicrosoftTrainingAccess(rawMs, [{...msMeta, verifiedFields:{...msMeta.verifiedFields, price:false}}]), null);
assert.equal(resolveMicrosoftTrainingAccess(rawMs, [{...msMeta, machineDecision:{...msMeta.machineDecision, policyId:"wrong"}}]), null);
assert.equal(resolveMicrosoftTrainingAccess(rawMs, [{...msMeta, pricingEvidence:[]}]), null);
assert.equal(resolveMicrosoftTrainingAccess(rawMs, [{...msMeta, pricingEvidence:[{...msMeta.pricingEvidence![0], scope:"A paid credential"}]}]), null);
assert.equal(resolveMicrosoftTrainingAccess({...rawMs, certificate:true}, rawMsRows), null);
const rawZero: Course = {...ms, microsoftTrainingAccess:undefined, priceText:"Free"};
assert.equal(getListedTrainingAccess(rawZero), null);
assert.equal(formatCoursePricing(rawZero), "Price not verified");
assert.equal(isExactPricePending(rawZero), true);
assert.equal(buildComparisonRows(rawZero, exactCourse)[0]?.status, "Insufficient data");
assert.equal(buildComparisonRows(rawZero, rawZero)[0]?.status, "Insufficient data");
assert.equal(getMicrosoftTrainingAccess({...ms, verifiedFields:{...ms.verifiedFields, price:false}}), null);
assert.equal(getMicrosoftTrainingAccess({...ms, externalUrl:"https://example.test/course"}), null);
assert.match(getListedTrainingAccess(academyCourses[0])?.note ?? "", /Certificate and exam terms are not verified/);
assert.equal(buildComparisonRows(academyCourses[0], exactCourse)[0]?.status, "Insufficient data");

console.log("[check:pricing-contract] Exact, starting-at, free, invalid-zero, listing-only training scope, and Compare regressions passed.");
