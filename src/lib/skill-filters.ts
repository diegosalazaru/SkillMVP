import type { Course } from "@/types/course";

export type SkillFilters = {
  platform: string;
  level: string;
  priceModel: string;
  language: string;
};

export const defaultSkillFilters: SkillFilters = {
  platform: "All",
  level: "All",
  priceModel: "All",
  language: "All"
};

const priceOptions = [
  { value: "All", label: "All" },
  { value: "free", label: "Free" },
  { value: "paid_once", label: "One-time payment" },
  { value: "subscription", label: "Subscription" },
  { value: "unknown", label: "Unknown" }
];

const sortedOptions = (values: string[]) => ["All", ...new Set(values.sort())];

export const getSkillFilterOptions = (skillCourses: readonly Course[]) => {
  const availablePricing = new Set<string>(skillCourses.map(({ priceModel }) => priceModel));
  return {
    platforms: sortedOptions(skillCourses.map(({ platform }) => platform)),
    levels: sortedOptions(skillCourses.map(({ level }) => level)),
    prices: priceOptions.filter(({ value }) => value === "All" || availablePricing.has(value)),
    languages: sortedOptions(skillCourses.map(({ language }) => language))
  };
};

const matches = (selection: string, value: string) =>
  selection === "All" || selection.toLowerCase() === value.toLowerCase();

export const filterSkillCourses = (skillCourses: readonly Course[], filters: SkillFilters) =>
  skillCourses.filter((course) =>
    matches(filters.platform, course.platform) &&
    matches(filters.level, course.level) &&
    (filters.priceModel === "All" || filters.priceModel === course.priceModel) &&
    matches(filters.language, course.language)
  );
