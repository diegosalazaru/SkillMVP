import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import decisionGradeManifest from "../data/decision-grade-manifest.json";
import BlogPostPage, { generateMetadata as generateBlogPostMetadata } from "../app/blog/[slug]/page";
import { metadata as blogMetadata } from "../app/blog/page";
import { blogPosts, powerBiGuideSlug } from "../src/lib/blog";
import { metadata as compareMetadata } from "../app/compare/page";
import CourseDetailPage from "../app/courses/[courseId]/page";
import robots from "../app/robots";
import sitemap from "../app/sitemap";
import SkillPage, {
  generateMetadata as generateSkillMetadata
} from "../app/skills/[skillSlug]/page";
import { getCompareSelectionHref } from "../src/components/CompareBar";
import { resolveSkillSlug } from "../src/lib/skill-routing";
import { AdPlaceholder } from "../src/components/AdPlaceholder";
import { SITE_URL } from "../src/config/siteConfig";
import { courses } from "../src/lib/catalog-adapter";
import { isCourseDetailIndexable } from "../src/lib/course-detail-seo";
import {
  getDecisionReadyPairsForSkill,
  getDecisionReadySkillSlugs
} from "../src/lib/decision-ready-comparisons";
import { buildSeoPageMetadata } from "../src/lib/metadata";
import { getAllSeoPages } from "../src/lib/seo/seoPages";
import { getCoursesForSkill, getSkillSummaries } from "../src/lib/skill-catalog";
import { defaultSkillFilters, filterSkillCourses, getSkillFilterOptions } from "../src/lib/skill-filters";
import SkillClient from "../app/skills/[skillSlug]/SkillClient";

const targetSkillSlugs = [
  "ai",
  "cybersecurity",
  "data-analysis",
  "cloud-computing",
  "project-management"
];

const expectedPairCounts = new Map([
  ["ai", 1],
  ["cybersecurity", 1],
  ["data-analysis", 3],
  ["cloud-computing", 3],
  ["project-management", 2]
]);

assert.equal(
  SITE_URL,
  "https://skillcompare.com",
  "SEO checks must use the production canonical host https://skillcompare.com."
);

assert.deepEqual(
  robots(),
  {
    rules: {
      userAgent: "*",
      allow: "/"
    },
    sitemap: `${SITE_URL}/sitemap.xml`
  },
  "robots.txt must allow crawling and advertise the production sitemap."
);

const compareRobots = compareMetadata.robots;
assert.equal(
  typeof compareRobots === "object" ? compareRobots?.index : undefined,
  false,
  "Compare must emit noindex."
);
assert.equal(
  typeof compareRobots === "object" ? compareRobots?.follow : undefined,
  true,
  "Compare must allow link following."
);
assert.equal(
  compareMetadata.alternates?.canonical,
  `${SITE_URL}/compare`,
  "Compare must preserve its route canonical for query-based comparisons."
);

const isNextNotFound = (error: unknown) =>
  error instanceof Error &&
  (error as Error & { digest?: string }).digest === "NEXT_NOT_FOUND";

assert.throws(
  () => BlogPostPage({ params: { slug: "missing-blog-post" } }),
  isNextNotFound,
  "Invalid blog slugs must use the Next.js not-found path."
);
assert.throws(
  () => CourseDetailPage({ params: { courseId: "missing-course" } }),
  isNextNotFound,
  "Invalid course IDs must use the Next.js not-found path."
);
assert.throws(
  () => SkillPage({ params: { skillSlug: "missing-skill" } }),
  isNextNotFound,
  "Invalid skill slugs must use the Next.js not-found path."
);

assert.equal(
  AdPlaceholder({}),
  null,
  "Inactive monetization placeholders must not render visible output."
);

const headingSources = {
  layout: readFileSync(resolve("app/layout.tsx"), "utf8"),
  home: readFileSync(resolve("app/HomeClient.tsx"), "utf8"),
  compare: readFileSync(resolve("app/compare/CompareClient.tsx"), "utf8"),
  blog: readFileSync(resolve("app/blog/page.tsx"), "utf8"),
  blogPost: readFileSync(resolve("app/blog/[slug]/page.tsx"), "utf8"),
  course: readFileSync(resolve("app/courses/[courseId]/CourseDetailClient.tsx"), "utf8"),
  skill: readFileSync(resolve("app/skills/[skillSlug]/SkillClient.tsx"), "utf8")
};
const pairCardSource = readFileSync(
  resolve("src/components/DecisionReadyPairCard.tsx"),
  "utf8"
);
const guideSource = readFileSync(
  resolve("src/components/SkillDecisionGuide.tsx"),
  "utf8"
);
const filtersSource = readFileSync(resolve("src/components/Filters.tsx"), "utf8");

assert.doesNotMatch(
  headingSources.layout,
  /<h1\b/,
  "Global site chrome must not own page-level H1 semantics."
);
for (const [surface, source] of Object.entries(headingSources).filter(
  ([surface]) => surface !== "layout"
)) {
  assert.match(source, /<h1\b/, `${surface} must provide a meaningful H1.`);
}

assert.deepEqual(
  getDecisionReadySkillSlugs(),
  targetSkillSlugs,
  "Only the five approved canonical skills should expose decision-ready guides."
);

const surfacedPairs = targetSkillSlugs.flatMap((skillSlug) => {
  const pairs = getDecisionReadyPairsForSkill(skillSlug);
  assert.equal(
    pairs.length,
    expectedPairCounts.get(skillSlug),
    `${skillSlug} should expose its approved manifest pair count.`
  );

  pairs.forEach((pair) => {
    assert.equal(
      pair.compareHref,
      `/compare?ids=${pair.left.id},${pair.right.id}`,
      "Compare links must preserve exact manifest pair order and IDs."
    );
    assert.ok(
      pair.differencePreview,
      "Each compact guide needs one factual difference preview."
    );
    assert.ok(
      Array.isArray(pair.uncertaintyLabels),
      "Each compact guide must preserve explicit uncertainty labels."
    );
  });

  return pairs.map((pair) => [pair.left.id, pair.right.id]);
});

assert.deepEqual(
  surfacedPairs,
  decisionGradeManifest.readinessPairs,
  "Every manifest pair should surface exactly once and in deterministic manifest order."
);

for (const skillSlug of targetSkillSlugs) {
  const metadata = generateSkillMetadata({ params: { skillSlug } });
  const canonical = metadata.alternates?.canonical;

  assert.equal(
    canonical,
    `${SITE_URL}/skills/${skillSlug}`,
    `${skillSlug} should retain its canonical URL.`
  );
  assert.equal(metadata.robots, undefined, `${skillSlug} must remain indexable.`);
  assert.match(
    String(metadata.description),
    skillSlug === "data-analysis"
      ? /free data visualisation and Power BI training with professional certificate programs/i
      : /source-backed pricing, decision differences, and known data gaps/i,
    `${skillSlug} metadata should express stable comparison intent.`
  );
  assert.doesNotMatch(
    `${String(metadata.title)} ${String(metadata.description)}`,
    /\$\d|USD\s*\d/i,
    "Volatile exact prices must stay out of metadata."
  );
}

const dataAnalysisMetadata = generateSkillMetadata({params:{skillSlug:"data-analysis"}});
const dataAnalysisPage = SkillPage({params:{skillSlug:"data-analysis"}});
assert.equal(dataAnalysisPage.props.editorialGuide?.href, `/blog/${powerBiGuideSlug}`);
assert.equal(dataAnalysisPage.props.editorialGuide?.prompt, "Preparing for the Power BI exam?");
assert.equal(dataAnalysisPage.props.relatedEditorialGuide?.href, "/blog/google-vs-ibm-data-analyst-certificate");
assert.equal(SkillPage({params:{skillSlug:"python"}}).props.relatedEditorialGuide?.href, "/blog/python-for-beginners-saylor-microsoft-google");
assert.equal(SkillPage({params:{skillSlug:"cloud-computing"}}).props.relatedEditorialGuide, undefined);
const pythonGuide = blogPosts.find(({ slug }) => slug === "python-for-beginners-saylor-microsoft-google");
assert.ok(pythonGuide?.internalLinks.some(({ href }) =>
  href === "/compare?ids=saylor-university-cs105,microsoft-learn-87c362119e3751b506a238e4"));
assert.ok(pythonGuide?.sources?.some(({ href }) => href === "https://developers.google.com/edu/python"));
const mlPage = () => SkillPage({params:{skillSlug:"machine-learning"}});
assert.equal(mlPage().props.relatedEditorialGuide?.href, "/blog/ibm-ai-engineering-vs-microsoft-learn");
const mlGuide = blogPosts.find(({ slug }) => slug === "ibm-ai-engineering-vs-microsoft-learn");
assert.ok(mlGuide);
for (const href of ["/compare?ids=ibm-ai-engineering-ibm,microsoft-learn-9d61457aeaaeb43bb1b142bc","/compare?ids=microsoft-learn-9d61457aeaaeb43bb1b142bc,microsoft-learn-9f8f8ef77425ddf17c9a6654"]) {
  assert.ok(mlGuide.internalLinks.some((link) => link.href === href));
}
for (const id of ["ibm-ai-engineering-ibm","microsoft-learn-9d61457aeaaeb43bb1b142bc","microsoft-learn-9f8f8ef77425ddf17c9a6654"]) {
  const course = getCoursesForSkill("machine-learning").find((record) => record.id === id);
  assert.ok(course);
  const original = course.verifiedFields;
  try {
    course.verifiedFields = { ...original, platform: false };
    assert.equal(mlPage().props.relatedEditorialGuide, undefined,
      "The machine learning guide requires all three verified listings.");
  } finally { course.verifiedFields = original; }
}
assert.equal(mlPage().props.decisionReadyPairs.length, 0,
  "The editorial guide must not introduce a decision-grade pair.");
const cloudPage = () => SkillPage({params:{skillSlug:"cloud-computing"}});
const cloudGuide = cloudPage().props.editorialGuide;
assert.equal(cloudGuide?.href, "/blog/az-400-vs-az-401");
assert.equal(cloudGuide?.prompt, "Planning a Microsoft DevOps credential?");
assert.equal(cloudPage().props.decisionReadyPairs.length, expectedPairCounts.get("cloud-computing"),
  "The editorial link must not displace decision-grade Cloud Computing pairs.");
const azureTraining = getCoursesForSkill("cloud-computing").filter((course) =>
  course.platform === "Microsoft Learn" &&
  course.title.startsWith("AZ-104:"));
assert.ok(azureTraining.length > 0);
const previousVerification = azureTraining.map(({verifiedFields}) => verifiedFields);
try {
  azureTraining.forEach((course) => { course.verifiedFields = undefined; });
  assert.equal(cloudPage().props.editorialGuide, undefined,
    "The DevOps exam guide must not appear without verified AZ-104 context.");
} finally {
  azureTraining.forEach((course, index) => { course.verifiedFields = previousVerification[index]; });
}
const aiPage = () => SkillPage({params:{skillSlug:"ai"}});
assert.equal(aiPage().props.editorialGuide?.href, "/blog/ai-901-vs-ai-900");
assert.equal(aiPage().props.editorialGuide?.afterResults, true);
assert.equal(dataAnalysisPage.props.editorialGuide?.afterResults, false);
assert.equal(cloudGuide?.afterResults, false);
assert.equal(aiPage().props.decisionReadyPairs.length, expectedPairCounts.get("ai"),
  "The AI-901 link must preserve decision-grade AI comparisons.");
for (const id of ["microsoft-learn-3a32dcc3d4d0eeb8054e9ec8", "microsoft-learn-652fe47399ff1d1ac505bc05"]) {
  const course = getCoursesForSkill("ai").find((record) => record.id === id);
  assert.ok(course);
  const previous = course.verifiedFields;
  try {
    course.verifiedFields = { ...previous, platform: false };
    assert.equal(aiPage().props.editorialGuide, undefined,
      "The AI-901 guide must not appear unless both matching paths are verified.");
  } finally {
    course.verifiedFields = previous;
  }
}
assert.equal(SkillPage({params:{skillSlug:"python"}}).props.editorialGuide, undefined);

assert.match(String(dataAnalysisMetadata.title), /^Compare data analysis courses and certificates/);
assert.match(dataAnalysisPage.props.decisionIntro,
  /free data visualisation training from data\.europa academy and free Power BI training from Microsoft Learn with Coursera professional certificates and the data analyst path on LinkedIn Learning/);
assert.equal(dataAnalysisPage.props.decisionReadyPairs.length, 3,
  "Updated copy must preserve the existing decision-grade guide and its three entries.");
const checkDataAnalysisCopyFallback = (id: string, patch: Partial<(typeof courses)[number]>) => {
  const course = courses.find((item) => item.id === id);
  assert.ok(course);
  const original = {...course};
  try {
    Object.assign(course, patch);
    const fallbackMetadata = generateSkillMetadata({params:{skillSlug:"data-analysis"}});
    const fallbackPage = SkillPage({params:{skillSlug:"data-analysis"}});
    assert.match(String(fallbackMetadata.title), /^Data Analysis course comparison guide/);
    assert.match(String(fallbackMetadata.description), /source-backed pricing, decision differences, and known data gaps/);
    assert.match(fallbackPage.props.decisionIntro, /source-backed pricing, decision differences, and known data gaps/);
    assert.doesNotMatch(fallbackPage.props.decisionIntro, /Power BI training|Coursera professional certificates/);
  } finally { Object.assign(course, original); }
};

type RuntimeCourse = (typeof courses)[number];
const unverify = (field: string) => (course: RuntimeCourse): Partial<RuntimeCourse> =>
  ({verifiedFields: {...course.verifiedFields, [field]: false}});
const fallbackCases: Array<{
  id: string;
  cases: Array<(course: RuntimeCourse) => Partial<RuntimeCourse>>;
}> = [
  {id: "data-europa-academy-10706", cases: [
    () => ({platform: "edX"}), unverify("platform"),
    () => ({title: "Different course"}), unverify("title"),
    () => ({priceModel: "unknown"}), unverify("price")
  ]},
  {id: "data-analytics-microsoft-learn", cases: [
    () => ({platform: "edX"}), unverify("platform"),
    () => ({priceModel: "unknown"}), unverify("price"),
    (course) => ({toolsTechnologies: course.toolsTechnologies?.filter((tool) => tool !== "Power BI")}),
    unverify("toolsTechnologies")
  ]},
  ...["google-data-analytics-google", "google-advanced-data-analytics-google"].map((id) => ({
    id, cases: [() => ({platform: "edX"} as const), unverify("platform"), () => ({credential: null}), unverify("credential")]
  })),
  {id: "become-data-analyst-linkedin-learning", cases: [
    () => ({platform: "edX"}), unverify("platform"),
    () => ({title: "Different path"}), unverify("title")
  ]}
];
for (const {id, cases} of fallbackCases) {
  const course = courses.find((item) => item.id === id);
  assert.ok(course);
  for (const patch of cases) checkDataAnalysisCopyFallback(id, patch(course));
}
assert.equal(generateSkillMetadata({params:{skillSlug:"data-analysis"}}).title, dataAnalysisMetadata.title);

assert.doesNotMatch(SkillPage({params:{skillSlug:"ai"}}).props.decisionIntro,
  /data\.europa academy|the data analyst path on LinkedIn Learning/);
assert.deepEqual(generateSkillMetadata({params:{skillSlug:"accessibility"}}).robots,
  {index:false,follow:true}, "Listing-only skill control must stay out of the index.");

assert.match(
  String(generateSkillMetadata({ params: { skillSlug: "ai" } }).title),
  /^AI course comparison guide/,
  "AI should retain its standard acronym casing in metadata and page copy."
);

assert.equal(
  getDecisionReadyPairsForSkill("frontend").length,
  0,
  "Non-target skills must not receive unsupported decision-ready claims."
);

assert.ok(
  headingSources.skill.indexOf("<SkillDecisionGuide") <
    headingSources.skill.indexOf("\n      <Filters"),
  "Comparison-ready entry points must remain before course discovery filters."
);
assert.match(
  filtersSource,
  /id="course-discovery-filters"/,
  "Course discovery filters need a stable displacement-measurement anchor."
);
assert.match(
  guideSource,
  /xl:grid-cols-3/,
  "The largest three-pair guides must use a compact desktop grid."
);
assert.equal(
  pairCardSource.match(/<Link\b/g)?.length,
  1,
  "Each decision-ready pair card must expose one internal CTA only."
);
assert.doesNotMatch(
  pairCardSource,
  /Material differences to inspect|What remains uncertain|View .* course details|<dl\b|<details\b|<h4\b/,
  "The expanded pre-list Compare hierarchy must not return to pair cards."
);
assert.match(
  pairCardSource,
  /min-h-11/,
  "The primary Compare CTA must retain a minimum 44 CSS px target."
);
assert.match(
  pairCardSource,
  /aria-label={`Open comparison:/,
  "Repeated visible CTA labels must retain pair-specific accessible names."
);

// The skill route must never offer values from unrelated offerings, and
// individual choices stay selectable even when their combination is empty.
const dataAnalysisCourses = getCoursesForSkill("data-analysis");
const pythonCourses = getCoursesForSkill("python");
const analysisFilters = getSkillFilterOptions(dataAnalysisCourses);
const pythonFilters = getSkillFilterOptions(pythonCourses);
const hasAdmittedSaylorDataAnalysis = dataAnalysisCourses.some(({ id, saylorListing }) =>
  (id === "saylor-university-prdv006" && saylorListing?.sourceUrl === "https://learn.saylor.org/course/prdv006") ||
  (id === "saylor-university-cs403" && saylorListing?.sourceUrl === "https://learn.saylor.org/course/cs403")
);
assert.deepEqual(analysisFilters.platforms, [
  "All",
  "Coursera",
  "LinkedIn Learning",
  "Microsoft Learn",
  ...(hasAdmittedSaylorDataAnalysis ? ["Saylor University"] : []),
  "data.europa academy"
], "Only the exact admitted Saylor spreadsheet or database listing can expand the expected provider list.");
const hasAdmittedSaylorPython = pythonCourses.some(({ id, saylorListing }) =>
  id === "saylor-university-cs105" &&
  saylorListing?.sourceUrl === "https://learn.saylor.org/course/cs105"
);
assert.deepEqual(pythonFilters.platforms, [
  "All",
  "Microsoft Learn",
  ...(hasAdmittedSaylorPython ? ["Saylor University"] : [])
], "Only the exact admitted Saylor Python listing can expand the expected provider list.");
assert.deepEqual(pythonFilters.prices, [{value: "All", label: "All"}, {value:"free", label:"Free"}]);
for (const [options, available] of [[analysisFilters, dataAnalysisCourses], [pythonFilters, pythonCourses]] as const) {
  assert.deepEqual(options.levels, ["All", ...[...new Set(available.map(({level}) => level))].sort()]);
  assert.deepEqual(options.languages, ["All", ...[...new Set(available.map(({language}) => language))].sort()]);
}
assert.ok(analysisFilters.prices.some(({value}) => value === "subscription"));
assert.equal(filterSkillCourses(dataAnalysisCourses, {
  ...defaultSkillFilters, platform: "data.europa academy", priceModel: "subscription"
}).length, 0);
assert.ok(filterSkillCourses(dataAnalysisCourses, {
  ...defaultSkillFilters, platform: "data.europa academy", priceModel: "free"
}).length > 0);
assert.deepEqual(getSkillFilterOptions(dataAnalysisCourses), analysisFilters);
assert.deepEqual(filterSkillCourses(pythonCourses, defaultSkillFilters), pythonCourses);
const skillRoute = (slug: string) => SkillClient({skillSlug:slug,decisionReadyPairs:[]});
assert.equal(skillRoute("data-analysis").key, skillRoute("data-analytics").key);
assert.notEqual(skillRoute("data-analysis").key, skillRoute("python").key,
  "Different skills must not reuse the filter state; Compare belongs to the outer provider.");

assert.equal(getCompareSelectionHref(["google-data-analytics-google", "data-analytics-microsoft-learn"]),
  "/compare?ids=google-data-analytics-google,data-analytics-microsoft-learn");
assert.equal(getCompareSelectionHref(["google-data-analytics-google"]), "/compare");
assert.equal(getCompareSelectionHref(["same", "same"]), "/compare");
for (const query of ["Power BI", "Microsoft Power BI", "PL-300", "análisis de datos"]) {
  assert.equal(resolveSkillSlug(query), "data-analysis", `${query} should route to the existing catalog.`);
}
assert.match(headingSources.skill, /onClick=\{resetFilters\}[\s\S]*?Clear filters/);

const compareBarSource = readFileSync(resolve("src/components/CompareBar.tsx"), "utf8");
assert.match(compareBarSource, /role="status" className="sr-only"[^]*?\{showTray \? \(/,
  "Comparison status must stay mounted when the visible tray is empty.");
assert.match(compareBarSource, /getElementById\("compare-navigation-link"\)\)\?\.focus\(\);\s*toggle\(id\);/,
  "Removing a course should move focus before its button disappears.");

const sitemapEntries = sitemap();
const sitemapUrls = sitemapEntries.map((entry) => entry.url).sort();
const indexableCourses = courses.filter((course) => isCourseDetailIndexable(course.id));
const expectedSitemapUrls = [
  `${SITE_URL}/`,
  `${SITE_URL}/blog`,
  ...blogPosts.map(({ slug }) => `${SITE_URL}/blog/${slug}`),
  ...getSkillSummaries(indexableCourses).map((skill) => `${SITE_URL}/skills/${skill.slug}`),
  ...indexableCourses.map((course) => `${SITE_URL}/courses/${course.id}`)
].sort();

assert.deepEqual(
  sitemapUrls,
  expectedSitemapUrls,
  "The sitemap should contain only the homepage, eligible skill hubs and course details, and the published blog index and articles."
);
assert.ok(
  sitemapEntries.every((entry) => entry.lastModified == null),
  "The sitemap must not add synthetic lastModified values."
);
assert.ok(
  !sitemapUrls.some((url) => url.includes("/compare")),
  "Compare must remain outside the sitemap."
);

assert.equal(blogMetadata.alternates?.canonical, `${SITE_URL}/blog`);
for (const { slug } of blogPosts) {
  const article = generateBlogPostMetadata({ params: { slug } });
  assert.equal(article.alternates?.canonical, `${SITE_URL}/blog/${slug}`);
  assert.ok(typeof article.robots !== "object" || article.robots?.index !== false);
}

const generatedSeoPages = getAllSeoPages();
assert.equal(generatedSeoPages.length, 20, "All 20 generated SEO routes should remain gated.");

for (const page of generatedSeoPages) {
  const metadata = buildSeoPageMetadata(page);
  const robots = metadata.robots;

  assert.equal(
    typeof robots === "object" ? robots?.index : undefined,
    false,
    `${page.slug} should remain noindex.`
  );
  assert.equal(
    typeof robots === "object" ? robots?.follow : undefined,
    true,
    `${page.slug} should remain follow.`
  );
  assert.ok(
    !sitemapUrls.includes(`${SITE_URL}/${page.slug}`),
    `${page.slug} should remain outside the sitemap.`
  );
}

console.log(
  `[check:selective-seo] PASS — ${targetSkillSlugs.length} canonical skills, ${surfacedPairs.length} manifest pairs, ${generatedSeoPages.length} gated generated routes, and ${sitemapUrls.length} sitemap URLs verified.`
);
