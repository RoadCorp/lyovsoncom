import type { ActivitiesSelect } from "@/payload-types";

/**
 * Projection for public activity cards, preview rails, and redirect lookups.
 * Excludes rich-text `notes` and search embeddings so list queries and Next.js
 * cache entries stay lean; a card reads review notes and ratings directly.
 */
export const activitySummarySelect = {
  slug: true,
  activityType: true,
  context: true,
  abandoned: true,
  reference: true,
  participants: true,
  reviews: { lyovson: true, note: true, rating: true },
  startedAt: true,
  finishedAt: true,
  publishedAt: true,
  visibility: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies ActivitiesSelect;
