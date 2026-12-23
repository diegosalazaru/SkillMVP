import assert from "node:assert/strict";

import { courses, formatPriceText } from "../src/lib/catalog-adapter";
import {
  buildComparisonRows,
  formatPricingOption,
  formatSourcePricingAmount,
  getActionablePricingOptions,
  getAcademyTrainingAccess,
  getMicrosoftTrainingAccess,
  getDecisionSummary,
  getCourseDecisionSummary,
  getCourseSnapshot,
  getPairDecisionReadiness,
  getPendingDataRisks,
  getVerifyBeforeEnrollingItems,
  type PricingOption
} from "../src/lib/decision-support";
import { isActionablePricingOption } from "../src/lib/pricing-contract";
import { CourseSchema, type Course as NormalizedCourse } from "../src/lib/schema/course";
import type { Course } from "../src/types/course";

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

// Two zero-price records can have distinct evidence scopes. A Saylor non-credit
// certificate is not established by another provider's free training path.
for (const [left, right] of [[saylorCourse, freeCourse], [freeCourse, saylorCourse]]) {
  const mixed = buildComparisonRows(left, right)[0];
  assert.equal(mixed.label, "Training access and pricing");
  assert.equal(mixed.status, "Insufficient data");
  assert.match(mixed.interpretation, /not directly comparable/);
  const summary = getDecisionSummary(left, right);
  assert.doesNotMatch(summary.similarities.join(" "), /both courses show Free (?:course|—)/i);
  assert.match(summary.uncertainty.join(" "), /training access and pricing/);
}
assert.equal(buildComparisonRows(freeCourse, {...freeCourse, id:"free-course-2"})[0].status, "Same");

// Exact real Python listing pair from the public catalog, in both orders.
const realSaylorPython = courses.find(({id}) => id === "saylor-university-cs105");
const microsoftPython = courses.find(({id}) => id === "microsoft-learn-87c362119e3751b506a238e4");
const microsoftPython2 = courses.find(({id}) => id === "microsoft-learn-a226ffdd9d73026ea9539476");
assert.ok(realSaylorPython?.saylorListing);
assert.ok(microsoftPython);
assert.ok(microsoftPython2);
const microsoftAccess = getMicrosoftTrainingAccess(microsoftPython);
assert.ok(microsoftAccess);
assert.match(microsoftAccess.label, /Free Microsoft Learn self-paced training/);
assert.match(microsoftAccess.note, /Certification exams and separately billed services are not included/);
assert.deepEqual(getActionablePricingOptions(microsoftPython), []);
assert.deepEqual(getCourseSnapshot(microsoftPython).pricing, [microsoftAccess.label, microsoftAccess.note]);
assert.match(getCourseSnapshot(microsoftPython).credential, /not verified/);
assert.match(getCourseDecisionSummary(microsoftPython).known.join(" "), /Free Microsoft Learn self-paced training/);
assert.doesNotMatch(getVerifyBeforeEnrollingItems(microsoftPython).join(" "), /trial terms|subscription renewal/);

for (const [left, right] of [[realSaylorPython, microsoftPython], [microsoftPython, realSaylorPython]]) {
  const mixed = buildComparisonRows(left, right)[0];
  assert.equal(mixed.label, "Training access and pricing");
  assert.equal(mixed.status, "Insufficient data");
  const values = [mixed.left, mixed.right];
  assert.ok(values.includes(realSaylorPython.priceText));
  assert.ok(values.includes(microsoftAccess.label));
  assert.equal(getPairDecisionReadiness(left, right).pricingReady, false);
  assert.equal(getPairDecisionReadiness(left, right).passes, false);
  const summary = getDecisionSummary(left, right);
  assert.doesNotMatch(summary.similarities.join(" "), /both courses show Free course and non-credit certificate/i);
  assert.match(summary.uncertainty.join(" "), /training access and pricing/);
  const risks = getPendingDataRisks([left, right]).join(" ");
  assert.match(risks, /Free Microsoft Learn training/);
  assert.match(risks, /Free non-credit access/);
  assert.doesNotMatch(risks, /actionable current amount|checkout terms/);
}

const sameMicrosoft = buildComparisonRows(microsoftPython, microsoftPython2)[0];
assert.equal(sameMicrosoft.status, "Same");
assert.equal(sameMicrosoft.left, microsoftAccess.label);
assert.equal(sameMicrosoft.right, microsoftAccess.label);
assert.match(sameMicrosoft.interpretation, /free training only/);
assert.match(getDecisionSummary(microsoftPython, microsoftPython2).similarities.join(" "), /both courses show Free Microsoft Learn self-paced training/);
assert.equal(getPairDecisionReadiness(microsoftPython, microsoftPython2).pricingReady, false);
assert.equal(buildComparisonRows(microsoftPython, exactCourse)[0].status, "Insufficient data");
assert.equal(buildComparisonRows(saylorCourse, unverifiedCourse)[0].status, "Insufficient data");

for (const candidate of [
  {...microsoftPython, id:"not-a-microsoft-listing"},
  {...microsoftPython, externalUrl:"https://example.test/course"},
  {...microsoftPython, verifiedFields:{...microsoftPython.verifiedFields, platform:false}},
  {...microsoftPython, verifiedFields:{...microsoftPython.verifiedFields, price:false}},
  {...microsoftPython, verifiedFields:{...microsoftPython.verifiedFields, pricingOptions:false}},
  {...microsoftPython, certificate:true},
  {...microsoftPython, pricingOptions:[free.option]},
  {...microsoftPython, priceAmount:null}
]) assert.equal(getMicrosoftTrainingAccess(candidate), null);
assert.equal(getMicrosoftTrainingAccess(saylorCourse), null);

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
  assert.equal(buildComparisonRows(academy, microsoftPython)[0].status, "Insufficient data");
  assert.equal(buildComparisonRows(microsoftPython, academy)[0].status, "Insufficient data");
  assert.equal(getAcademyTrainingAccess({...academy, externalUrl:"https://example.test/academy"}), null);
  assert.equal(getAcademyTrainingAccess({...academy, verifiedFields:{...academy.verifiedFields, price:false}}), null);
  assert.equal(getAcademyTrainingAccess({...academy, verifiedFields:{...academy.verifiedFields, pricingOptions:false}}), null);
  assert.equal(getAcademyTrainingAccess({...academy, priceAmount:null}), null);
  assert.equal(getAcademyTrainingAccess({...academy, certificate:true}), null);
  assert.equal(getAcademyTrainingAccess({...academy, pricingOptions:[exactPaidOption as PricingOption]}), null);
}
assert.equal(getAcademyTrainingAccess(saylorCourse), null);
assert.equal(getAcademyTrainingAccess({...startingCourse, title:"Synthetic qualified DataCamp path"}), null);

console.log("[check:pricing-contract] Exact, starting-at, free, invalid-zero, and Compare regressions passed.");
