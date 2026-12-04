export const ACADEMY_SOURCE_ID = "data-europa-academy-export";
export const ACADEMY_PLATFORM = "data.europa academy";
export const ACADEMY_BASE = "https://data.europa.eu";
export const ACADEMY_EXPORT = ACADEMY_BASE + "/sites/default/files/csv-export/zip/academy-courses.zip";
export const ACADEMY_HANDBOOK = "https://dataeuropa.gitlab.io/data-provider-manual/academy/";
export const ACADEMY_RIGHTS = ACADEMY_BASE + "/en/copyright-notice";
export const ACADEMY_LICENSE = "https://creativecommons.org/licenses/by/4.0/";
export const ACADEMY_POLICY = {
  actor: "skillmvp:source-ready-policy",
  policyId: "data-europa-academy-export-listing",
  policyVersion: "1.0.0",
  sourceId: ACADEMY_SOURCE_ID,
  allowedSourceType: "official_provider_export",
  allowedSourceHosts: ["data.europa.eu"]
} as const;

export const ACADEMY_SCOPE = {
  "10702": ["improving-open-data-and-metadata-quality", "Improving open data and metadata quality", 6, "advanced"],
  "10705": ["including-data-your-communication", "Including data in your communication", 10, "beginner"],
  "10706": ["introducing-data-visualisation", "Introducing data visualisation", 10, "beginner"],
  "10707": ["inspiring-through-data-visualisation", "Inspiring through data visualisation", 8, "beginner"]
} as const;
export const ACADEMY_COUNT = Object.keys(ACADEMY_SCOPE).length;
export const ACADEMY_ID_PREFIX = "data-europa-academy-";
export const ACADEMY_CHANGES = "Selected and normalized first-party course listing facts.";
export const ACADEMY_PROVIDER = "European Union";
export const academyCourseUrl = (nativeId: keyof typeof ACADEMY_SCOPE) =>
  ACADEMY_BASE + "/en/academy/" + ACADEMY_SCOPE[nativeId][0];

type AcademyOriginMetadata = {
  sourceUrl?: string;
  ingestion?: { sourceIdentity?: { sourceId: string } };
  machineDecision?: { policyId: string };
};

export const isOfficialAcademyUrl = (value: string | undefined) => {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.origin === ACADEMY_BASE && !url.username && !url.password &&
      (url.pathname === "/en/academy" || url.pathname.startsWith("/en/academy/"));
  } catch {
    return false;
  }
};

export const hasAcademyOriginMetadata = (metadata: AcademyOriginMetadata) =>
  metadata.ingestion?.sourceIdentity?.sourceId === ACADEMY_SOURCE_ID ||
  metadata.machineDecision?.policyId === ACADEMY_POLICY.policyId ||
  isOfficialAcademyUrl(metadata.sourceUrl);

export const isAcademyCourseOrigin = (course: { id: string; platform: string; externalUrl: string }) =>
  course.id.startsWith(ACADEMY_ID_PREFIX) || course.platform.trim().toLowerCase() === ACADEMY_PLATFORM ||
  isOfficialAcademyUrl(course.externalUrl);
