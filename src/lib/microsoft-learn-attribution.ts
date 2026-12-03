import { z } from "zod";

import { AcceptedSourceMetadataSchema } from "./schema/candidate";

const OriginalCreditSchema = z.object({
  creator: z.literal("Microsoft"),
  sourceUrl: z.string(),
  license: z.literal("CC BY 4.0"),
  licenseUrl: z.literal("https://creativecommons.org/licenses/by/4.0/"),
  changes: z.literal("Selected and normalized factual learning path fields.")
});
const CourseUrl = /^https:\/\/learn\.microsoft\.com\/en-us\/training\/paths\/([a-z0-9]+(?:-[a-z0-9]+)*)\/$/;
const Revision = /^[a-f0-9]{40}$/;
const Digest = /^[a-f0-9]{64}$/;

export const getMicrosoftLearnAttribution = (
  course: { id: string; platform: string; externalUrl: string },
  input: unknown
) => {
  const match = CourseUrl.exec(course.externalUrl);
  const parsed = AcceptedSourceMetadataSchema.safeParse(input);
  if (!match || course.platform !== "Microsoft Learn" || !parsed.success) return null;
  const { data: metadata } = parsed;
  if (
    metadata.courseId !== course.id || metadata.sourceUrl !== course.externalUrl ||
    metadata.sourceType !== "official_provider_repository" ||
    metadata.publicationStatus !== "published" || metadata.verificationStatus === "pending" ||
    metadata.ingestion?.platform !== "Microsoft Learn" || metadata.ingestion.provider !== "Microsoft" ||
    metadata.ingestion.sourceIdentity?.sourceId !== "microsoft-learn-github" ||
    metadata.ingestion.availability.status !== "current" ||
    metadata.machineDecision?.policyId !== "microsoft-learn-github-listing" ||
    metadata.machineDecision.outcome !== "publish" ||
    typeof metadata.sourceRecordDigest !== "string" || !Digest.test(metadata.sourceRecordDigest) ||
    typeof metadata.sourceRevision !== "string" || !Revision.test(metadata.sourceRevision)
  ) return null;

  const repositoryPath = "https://github.com/MicrosoftDocs/learn/blob/" + metadata.sourceRevision;
  const exactSourceUrl = repositoryPath + "/learn-pr/paths/" + match[1] + "/index.yml";
  const credit = OriginalCreditSchema.safeParse(metadata.attribution);
  if (
    !credit.success || credit.data.sourceUrl !== exactSourceUrl ||
    !metadata.fieldEvidence?.some((item) => item.field === "title" && item.sourceUrl === exactSourceUrl)
  ) return null;

  return {
    ...credit.data,
    creator: "Microsoft and contributors",
    noticesUrl: repositoryPath + "/ThirdPartyNotices"
  };
};
