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

export const generateMetadata = ({ params }: SkillPageProps): Metadata => {
  const skill = getSkillSummary(params.skillSlug);

  if (!skill) {
    notFound();
  }

  const skillCourses = getCoursesForSkill(skill.slug);
  const courseCount = skillCourses.length;
  const pairCount = getDecisionReadyPairsForSkill(skill.slug).length;
  const metadata = buildPageMetadata({
    title: pairCount > 0
      ? `${skill.title} course comparison guide | Skills Compare`
      : `Compare ${skill.title} courses online | Skills Compare`,
    description: pairCount > 0 ? getDecisionReadySkillIntro({
      courseCount,
      pairCount,
      skillTitle: skill.title
    }) : `Compare ${courseCount} ${skill.title} courses by platform, price, duration, and level before choosing.`,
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

  const decisionReadyPairs = getDecisionReadyPairsForSkill(params.skillSlug);
  const decisionIntro =
    skill && decisionReadyPairs.length > 0
      ? getDecisionReadySkillIntro({
          courseCount: getCoursesForSkill(skill.slug).length,
          pairCount: decisionReadyPairs.length,
          skillTitle: skill.title
        })
      : undefined;

  return (
    <SkillClient
      skillSlug={params.skillSlug}
      decisionReadyPairs={decisionReadyPairs}
      decisionIntro={decisionIntro}
    />
  );
}
