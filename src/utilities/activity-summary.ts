import type { ActivitiesSelect } from "@/payload-types";

/**
 * Projection for public activity cards, preview rails, and redirect lookups.
 * Excludes rich-text `notes`, review ratings, and search embeddings so list
 * queries and Next.js cache entries stay lean; a card's dek is its first
 * participant's plain-text review note.
 */
export const activitySummarySelect = {
  slug: true,
  activityType: true,
  reference: true,
  participants: true,
  reviews: { lyovson: true, note: true },
  startedAt: true,
  finishedAt: true,
  publishedAt: true,
  visibility: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies ActivitiesSelect;
