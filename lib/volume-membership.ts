type VolumeMembershipInput = {
  memberIds: string[];
  representativeIds: string[];
  publishedIds: Iterable<string>;
  existingIds: Iterable<string>;
  requireFourPublished: boolean;
};

export type VolumeMembershipError = "published_only" | "four_required" | null;

export function validateVolumeMembership({
  memberIds,
  representativeIds,
  publishedIds,
  existingIds,
  requireFourPublished,
}: VolumeMembershipInput): VolumeMembershipError {
  const published = new Set(publishedIds);
  const existing = new Set(existingIds);
  if (memberIds.some((id) => !published.has(id) && !existing.has(id))) return "published_only";

  if (
    requireFourPublished
    && (
      memberIds.filter((id) => published.has(id)).length < 4
      || representativeIds.length !== 4
      || representativeIds.some((id) => !published.has(id))
    )
  ) return "four_required";

  return null;
}
