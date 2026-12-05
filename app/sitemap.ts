import type { MetadataRoute } from "next";
import { SITE_URL } from "../src/config/siteConfig";
import { blogPosts } from "../src/lib/blog";
import { courses } from "../src/lib/catalog-adapter";
import { isCourseDetailIndexable } from "../src/lib/course-detail-seo";
import { getSkillSummaries } from "../src/lib/skill-catalog";

export default function sitemap(): MetadataRoute.Sitemap {
  const indexableCourses = courses.filter((course) => isCourseDetailIndexable(course.id));
  const skills = getSkillSummaries(indexableCourses);

  return [
    {
      url: `${SITE_URL}/`,
      priority: 1
    },
    { url: `${SITE_URL}/blog` },
    ...blogPosts.map(({ slug }) => ({ url: `${SITE_URL}/blog/${slug}` })),
    ...skills.map((skill) => ({
      url: `${SITE_URL}/skills/${skill.slug}`,
      priority: 0.8
    })),
    ...indexableCourses.map((course) => ({
      url: `${SITE_URL}/courses/${course.id}`,
      priority: 0.7
    }))
  ];
}
