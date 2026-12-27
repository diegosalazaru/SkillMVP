import { beginnerPythonGuideSlug, getBlogPost, machineLearningGuideSlug, powerBiGuideSlug } from "@/lib/blog";
import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCoursesForSkill, getSkillSummary } from "@/lib/skill-catalog";
import { isCourseDetailIndexable } from "@/lib/course-detail-seo";
import {
  getDecisionReadyPairsForSkill,
  getDecisionReadySkillIntro
} from "@/lib/decision-ready-comparisons";
import { buildPageMetadata } from "@/lib/metadata";
import SkillClient from "./SkillClient";

type SkillPageProps = {
  params: {
    skillSlug: string;
  };
};

const dataAnalysisCopy = {
  title: "Compare data analysis courses and certificates | Skills Compare",
  description: "Compare free data visualisation and Power BI training with professional certificate programs. Check pricing, course differences, and known data gaps.",
  intro: "Compare free data visualisation training from data.europa academy and free Power BI training from Microsoft Learn with Coursera professional certificates and the data analyst path on LinkedIn Learning. Check content, time and cost before choosing."
};

const ai901Training = [
  {
    id: "microsoft-learn-3a32dcc3d4d0eeb8054e9ec8",
    title: "AI concepts for developers and technology professionals",
    url: "https://learn.microsoft.com/en-us/training/paths/ai-concepts/"
  },
  {
    id: "microsoft-learn-652fe47399ff1d1ac505bc05",
    title: "Get started with AI applications and agents on Azure",
    url: "https://learn.microsoft.com/en-us/training/paths/get-started-ai-apps-agents/"
  }
];

const machineLearningTraining = [
  {
    "id": "ibm-ai-engineering-ibm",
    "title": "IBM AI Engineering Professional Certificate",
    "url": "https://www.coursera.org/professional-certificates/ai-engineer",
    "platform": "Coursera"
  },
  {
    "id": "microsoft-learn-9d61457aeaaeb43bb1b142bc",
    "title": "Create machine learning models",
    "url": "https://learn.microsoft.com/en-us/training/paths/create-machine-learn-models/",
    "platform": "Microsoft Learn"
  },
  {
    "id": "microsoft-learn-9f8f8ef77425ddf17c9a6654",
    "title": "Build machine learning solutions using Azure Databricks",
    "url": "https://learn.microsoft.com/en-us/training/paths/build-operate-machine-learning-solutions-azure-databricks/",
    "platform": "Microsoft Learn"
  }
];

const getDataAnalysisCopy = (skillSlug: string, courses: ReturnType<typeof getCoursesForSkill>) => {
  if (skillSlug !== "data-analysis") return undefined;
  const hasFreeExample = (
    id: string, platform: string, supportsTopic: (course: (typeof courses)[number]) => boolean
  ) => courses.some((course) =>
    course.id === id && course.platform === platform && course.verifiedFields?.platform === true &&
    supportsTopic(course) &&
    course.priceModel === "free" && course.verifiedFields?.price === true);
  const hasProfessionalCertificates = ["google-data-analytics-google", "google-advanced-data-analytics-google"]
    .every((id) => courses.some((course) =>
      course.id === id && course.platform === "Coursera" && course.verifiedFields?.platform === true &&
      course.credential?.type === "professional_certificate" && course.verifiedFields?.credential === true));
  const hasVerifiedTitle = (course: (typeof courses)[number], title: string) => {
    const verification = course.verifiedFields;
    return course.title === title && verification != null &&
      "title" in verification && verification.title === true;
  };
  const hasAnalystPath = courses.some((course) =>
    course.id === "become-data-analyst-linkedin-learning" && course.platform === "LinkedIn Learning" &&
    hasVerifiedTitle(course, "Become a Data Analyst") && course.verifiedFields?.platform === true);
  return hasFreeExample("data-europa-academy-10706", "data.europa academy",
    (course) => hasVerifiedTitle(course, "Introducing data visualisation")) &&
    hasFreeExample("data-analytics-microsoft-learn", "Microsoft Learn",
      (course) => course.verifiedFields?.toolsTechnologies === true &&
        course.toolsTechnologies?.includes("Power BI") === true) &&
    hasProfessionalCertificates && hasAnalystPath
    ? dataAnalysisCopy : undefined;
};

export const generateMetadata = ({ params }: SkillPageProps): Metadata => {
  const skill = getSkillSummary(params.skillSlug);

  if (!skill) {
    notFound();
  }

  const skillCourses = getCoursesForSkill(skill.slug);
  const courseCount = skillCourses.length;
  const pairCount = getDecisionReadyPairsForSkill(skill.slug).length;
  const copy = getDataAnalysisCopy(skill.slug, skillCourses);
  const metadata = buildPageMetadata({
    title: copy?.title ?? (pairCount > 0
      ? `${skill.title} course comparison guide | Skills Compare`
      : `Compare ${skill.title} courses online | Skills Compare`),
    description: copy?.description ?? (pairCount > 0 ? getDecisionReadySkillIntro({
      courseCount,
      pairCount,
      skillTitle: skill.title
    }) : `Compare ${courseCount} ${skill.title} courses by platform, price, duration, and level before choosing.`),
    path: `/skills/${skill.slug}`
  });

  return skillCourses.some((course) => isCourseDetailIndexable(course.id))
    ? metadata
    : { ...metadata, robots: { index: false, follow: true } };
};

export default function SkillPage({ params }: SkillPageProps) {
  const skill = getSkillSummary(params.skillSlug);
  if (!skill) {
    notFound();
  }

  const skillCourses = getCoursesForSkill(skill.slug);
  const decisionReadyPairs = getDecisionReadyPairsForSkill(params.skillSlug);
  const decisionIntro =
    decisionReadyPairs.length > 0
      ? getDataAnalysisCopy(skill.slug, skillCourses)?.intro ?? getDecisionReadySkillIntro({
          courseCount: skillCourses.length,
          pairCount: decisionReadyPairs.length,
          skillTitle: skill.title
        })
      : undefined;

  const guideTopic = skill.slug === "data-analysis"
    ? { slug: powerBiGuideSlug, prompt: "Preparing for the Power BI exam?" }
    : skill.slug === "cloud-computing" && skillCourses.some((course) =>
      course.platform === "Microsoft Learn" && course.verifiedFields?.platform === true &&
      "title" in course.verifiedFields && course.verifiedFields.title === true &&
      course.title.startsWith("AZ-104:"))
      ? { slug: "az-400-vs-az-401", prompt: "Planning a Microsoft DevOps credential?" }
      : skill.slug === "ai" && ai901Training.every(({ id, title, url }) => skillCourses.some((course) =>
        course.id === id && course.title === title && course.externalUrl === url &&
        course.platform === "Microsoft Learn" && course.verifiedFields?.platform === true &&
        "title" in course.verifiedFields && course.verifiedFields.title === true))
        ? { slug: "ai-901-vs-ai-900", prompt: "Planning to take the Microsoft AI-901 exam?" }
        : undefined;
  const guide = guideTopic ? getBlogPost(guideTopic.slug) : undefined;
  const relatedGuide = skill.slug === "data-analysis"
    ? getBlogPost("google-vs-ibm-data-analyst-certificate")
    : skill.slug === "python" ? getBlogPost(beginnerPythonGuideSlug)
    : skill.slug === "machine-learning" && machineLearningTraining.every(({ id, title, url, platform }) =>
      skillCourses.some((course) => course.id === id && course.title === title &&
        course.externalUrl === url && course.platform === platform &&
        course.verifiedFields?.platform === true && "title" in course.verifiedFields &&
        course.verifiedFields.title === true))
      ? getBlogPost(machineLearningGuideSlug) : undefined;
  return (
    <SkillClient
      skillSlug={params.skillSlug}
      decisionReadyPairs={decisionReadyPairs}
      decisionIntro={decisionIntro}
      relatedEditorialGuide={relatedGuide ? { href: `/blog/${relatedGuide.slug}`, label: relatedGuide.title } : undefined}
      editorialGuide={guide && guideTopic
        ? {
          href: `/blog/${guide.slug}`,
          label: guide.title,
          prompt: guideTopic.prompt,
          afterResults: skill.slug === "ai"
        }
        : undefined}
    />
  );
}
