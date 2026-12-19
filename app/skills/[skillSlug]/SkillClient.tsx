"use client";

import { createElement, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CourseCard } from "@/components/CourseCard";
import { SkillDecisionGuide } from "@/components/SkillDecisionGuide";
import { Filters } from "@/components/Filters";
import { AdPlaceholder } from "@/components/AdPlaceholder";
import { courses } from "@/lib/catalog-adapter";
import { getCoursesForSkill, getSkillAlternatives, getSkillIntro } from "@/lib/skill-catalog";
import { defaultSkillFilters, filterSkillCourses, getSkillFilterOptions } from "@/lib/skill-filters";
import type { DecisionReadyPair } from "@/lib/decision-ready-comparisons";
import { slugify, titleFromSlug } from "@/utils/slugify";
import { useCompareSelection } from "@/contexts/CompareSelectionContext";
import type { Course } from "@/types/course";

const LAST_SKILL_KEY = "skills-compare-last-skill";

const normalizeSkillSlug = (value: string) => {
  const normalized = slugify(value);

  const withoutPrefix = normalized.startsWith("skills")
    ? normalized.replace(/^skills-?/, "")
    : normalized;

  const aliases: Record<string, string> = {
    "machine": "machine-learning",
    "ai-fundamentals": "ai",
    "prompt-engineering": "ai",
    "llms": "ai",
    "data-analytics": "data-analysis"
  };

  return aliases[withoutPrefix] ?? withoutPrefix;
};

type SkillClientProps = {
  skillSlug: string;
  decisionReadyPairs: DecisionReadyPair[];
  decisionIntro?: string;
  editorialGuide?: { href: string; label: string; prompt: string; afterResults?: boolean };
  relatedEditorialGuide?: { href: string; label: string };
};

export default function SkillClient({ skillSlug: rawSkillSlug, ...props }: SkillClientProps) {
  const skillSlug = rawSkillSlug ? normalizeSkillSlug(rawSkillSlug) : "";
  // A skill change resets local filters without remounting the Compare provider.
  return createElement(SkillContent, { ...props, skillSlug, key: skillSlug });
}

function SkillContent({
  skillSlug,
  decisionReadyPairs,
  decisionIntro,
  editorialGuide,
  relatedEditorialGuide
}: SkillClientProps) {
  const { selectedIds, clear } = useCompareSelection();
  const [filters, setFilters] = useState(defaultSkillFilters);
  const filterSummary = useRef<HTMLParagraphElement>(null);
  const resetFilters = () => {
    setFilters(defaultSkillFilters);
    filterSummary.current?.focus();
  };
  const skillCourses = useMemo(() => getCoursesForSkill(skillSlug), [skillSlug]);
  const skillExists = skillCourses.length > 0;
  const alternatives = useMemo(() => getSkillAlternatives(), []);
  const filterOptions = useMemo(() => getSkillFilterOptions(skillCourses), [skillCourses]);

  useEffect(() => {
    if (typeof window !== "undefined" && skillSlug) {
      window.localStorage.setItem(LAST_SKILL_KEY, skillSlug);
    }
  }, [skillSlug]);

  const skillTitle = titleFromSlug(skillSlug);
  const selectedCourses = selectedIds
    .map((id) => courses.find((course) => course.id === id))
    .filter((course): course is Course => course != null);
  const hasOtherSkillSelection =
    selectedIds.length === 2 &&
    Boolean(skillSlug) &&
    selectedCourses.every((course) =>
      course.skillTags.every((tag) => slugify(tag) !== skillSlug)
    );
  const skillIntro = skillExists
    ? decisionReadyPairs.length > 0 && decisionIntro
      ? decisionIntro
      : getSkillIntro({
          slug: skillSlug,
          title: skillTitle,
          courseCount: skillCourses.length
        })
    : null;
  const availablePlatforms = Array.from(
    new Set(skillCourses.map((course) => course.platform))
  ).join(", ");
  const availableLevels = Array.from(
    new Set(skillCourses.map((course) => course.level))
  ).join(", ");

  const filteredCourses = useMemo(
    () => filterSkillCourses(skillCourses, filters), [skillCourses, filters]
  );

  const filteredCertificateCount = filteredCourses.filter(
    (course) => course.certificate
  ).length;
  const hasActiveFilters = Object.values(filters).some((value) => value !== "All");

  const guideLink = editorialGuide ? (
    <p className="text-sm text-slate-700">
      {editorialGuide.prompt}{" "}
      <Link href={editorialGuide.href} className="font-medium text-blue-700 underline">{editorialGuide.label}</Link>
    </p>
  ) : null;

  return (
    <section className="flex flex-col gap-8 sm:gap-10">
      <div className="rounded-[1.75rem] border border-slate-200/80 bg-white/90 p-5 shadow-[0_24px_70px_-50px_rgba(15,23,42,0.45)] sm:p-8 lg:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-blue-700">
          Skill
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-4xl lg:text-5xl">
          {skillExists ? skillTitle : "Skill not found"}
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 sm:text-lg">
          {skillIntro ??
            "We do not have validated courses for this skill yet. Review available alternatives in the catalog."}
        </p>

      </div>

      {hasOtherSkillSelection ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <p>
            You have two courses selected from another skill. Clear them to compare courses in this skill.
          </p>
          <button
            type="button"
            onClick={clear}
            className="min-h-11 shrink-0 rounded-xl border border-amber-300 bg-white px-4 py-2 font-semibold"
          >
            Clear selection
          </button>
        </div>
      ) : null}

      {skillExists ? (
        <SkillDecisionGuide
          pairs={decisionReadyPairs}
          skillTitle={skillTitle}
        />
      ) : null}

      {!editorialGuide?.afterResults ? guideLink : null}

      <Filters
        value={filters}
        onChange={setFilters}
        options={filterOptions}
      />

      {skillExists ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 text-sm text-slate-600">
          <p ref={filterSummary} tabIndex={-1} role="status">
            <span className="font-semibold text-slate-900">{filteredCourses.length}</span> of{" "}
            {skillCourses.length} courses shown{hasActiveFilters ? " with current filters" : ""}.
          </p>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
            {filteredCertificateCount} with certificate shown
          </span>
        </div>
      ) : null}

      {!skillExists ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
          <p>
            We could not find validated courses for this skill. You can review real alternatives in the catalog.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex rounded-lg border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:border-blue-300"
          >
            View available alternatives
          </Link>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {alternatives.map((skill) => (
              <Link
                key={skill.slug}
                href={`/skills/${skill.slug}`}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-300"
              >
                {skill.title}
              </Link>
            ))}
          </div>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
          <p>No courses match these filters.</p>
          <button type="button" onClick={resetFilters}
            className="mt-4 min-h-11 rounded-lg border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid items-stretch gap-6 lg:grid-cols-2">
          {filteredCourses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}

      {editorialGuide?.afterResults ? guideLink : null}
      {relatedEditorialGuide ? (
        <Link href={relatedEditorialGuide.href} className="self-start text-sm font-medium text-blue-700 underline">{relatedEditorialGuide.label}</Link>
      ) : null}

      {skillExists ? (
        <details className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_14px_36px_-30px_rgba(15,23,42,0.4)] sm:p-6">
          <summary className="cursor-pointer list-none font-semibold text-slate-950">
            How to compare these courses
            <span className="ml-2 text-sm font-normal text-slate-500 group-open:hidden">
              Show guidance
            </span>
          </summary>
          <ul className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Price", "Compare total cost and certificate fees."],
              ["Duration", "Check workload against your schedule."],
              ["Level", "Match the course to your experience."],
              ["Certificate", "Verify availability and payment terms."],
              ["Platform", "Consider format, support, and language."]
            ].map(([label, help]) => (
              <li key={label} className="rounded-lg bg-slate-50 px-3 py-2">
                <span className="block font-semibold text-slate-800">{label}</span>
                <span>{help}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {skillExists ? (
        <p className="text-sm text-slate-500">
          {skillCourses.length} courses in the catalog
          {availablePlatforms ? ` across ${availablePlatforms}` : ""}
          {availableLevels ? `, with ${availableLevels} levels shown` : ""}.
        </p>
      ) : null}

      <AdPlaceholder />
    </section>
  );
}
