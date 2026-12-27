import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { courses } from "@/lib/catalog-adapter";
import { isCourseDetailIndexable } from "@/lib/course-detail-seo";
import { buildPageMetadata } from "@/lib/metadata";
import { powerBiGuideSlug } from "@/lib/blog";
import { getAcademyAttribution } from "@/lib/data-europa-academy-attribution";
import { getMicrosoftLearnAttribution } from "@/lib/microsoft-learn-attribution";
import sourceMetadata from "../../../data/normalized/course-source-metadata.json";
import CourseDetailClient from "./CourseDetailClient";
import { SaylorCourseDisclosure } from "./SaylorCourseDisclosure";
import { DrChuckCourseDisclosure } from "./DrChuckCourseDisclosure";

type CoursePageProps = {
  params: {
    courseId: string;
  };
};

export async function generateMetadata({
  params
}: CoursePageProps): Promise<Metadata> {
  const course = courses.find((item) => item.id === params.courseId);

  if (!course) {
    notFound();
  }

  const isMicrosoftDataAnalyticsPath = course.id === "data-analytics-microsoft-learn";

  const metadata = buildPageMetadata({
    title: isMicrosoftDataAnalyticsPath
      ? "Microsoft Data Analytics: Free Power BI Training | Skills Compare"
      : `${course.title} | Skills Compare`,
    description: isMicrosoftDataAnalyticsPath
      ? "Compare this free, four-module Microsoft Learn path for Power BI data analytics and see how it differs from the separate PL-300 certification exam."
      : course.shortDescription ??
        `Compare details for ${course.title} on ${course.platform}: level, price, duration, and certificate.`,
    path: `/courses/${course.id}`
  });

  return isCourseDetailIndexable(course.id)
    ? metadata
    : { ...metadata, robots: { index: false, follow: true } };
}

export default function CourseDetailPage({ params }: CoursePageProps) {
  const course = courses.find((item) => item.id === params.courseId);
  if (!course) notFound();

  const sources = sourceMetadata.filter((record) => record.courseId === course.id);
  const academyCredit = sources.length === 1 ? getAcademyAttribution(course, sources[0]) : null;
  const attribution = academyCredit ??
    (sources.length === 1 ? getMicrosoftLearnAttribution(course, sources[0]) : null);

  return (
    <>
      <CourseDetailClient courseId={course.id} />
      {course.id === "data-analytics-microsoft-learn" && (
        <aside aria-label="PL-300 exam preparation" className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">
          <h2 className="font-semibold text-slate-900">Preparing for PL-300?</h2>
          <p className="mt-2">
            This learning path is free training, not the certification exam.{" "}
            <a className="underline" href={`/blog/${powerBiGuideSlug}`}>Compare free and paid PL-300 prep options</a>.
          </p>
        </aside>
      )}
      {course.saylorListing && <SaylorCourseDisclosure listing={course.saylorListing} />}
      {course.drChuckListing && <DrChuckCourseDisclosure listing={course.drChuckListing} />}
      {attribution && (
        <aside aria-label="Source attribution" className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">
          <h2 className="font-semibold text-slate-900">Source attribution</h2>
          <p className="mt-2">
            {academyCredit ? "Selected course listing facts from" : "Selected learning path facts from"}{" "}
            <a className="underline" href={attribution.sourceUrl}>{attribution.creator}</a>
            , licensed under{" "}
            <a className="underline" href={attribution.licenseUrl}>{attribution.license}</a>.
            {" "}{attribution.changes} This credit does not imply endorsement.{" "}
            <a className="underline" href={attribution.noticesUrl}>{academyCredit ? "European Union reuse notice" : "Original notices"}</a>.
          </p>
        </aside>
      )}
    </>
  );
}
