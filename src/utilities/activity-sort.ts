import type { PaginatedDocs, Payload, Where } from "payload";
import type { Activity } from "@/payload-types";
import { activitySummarySelect } from "@/utilities/activity-summary";
import { hydrateReferenceImages } from "@/utilities/hydrate-reference-images";
import { getActivityDateValue } from "@/utilities/routes";

type ActivityDateOrderInput = Pick<
  Activity,
  "finishedAt" | "id" | "publishedAt" | "startedAt"
>;

function getDisplayTimestamp(activity: ActivityDateOrderInput): number {
  const value = getActivityDateValue(activity);
  return value ? Date.parse(value) || 0 : 0;
}

/**
 * Sorts activities descending by the date they display (`finishedAt ||
 * startedAt || publishedAt`), breaking ties by descending id. Postgres `ORDER
 * BY finished_at DESC` floats in-progress rows (`finishedAt IS NULL`) ahead of
 * finished work in arbitrary order; sorting on the displayed date keeps every
 * list chronological.
 */
export function sortActivitiesByDisplayDate<T extends ActivityDateOrderInput>(
  activities: readonly T[]
): T[] {
  return [...activities].sort((left, right) => {
    const diff = getDisplayTimestamp(right) - getDisplayTimestamp(left);
    return diff === 0 ? right.id - left.id : diff;
  });
}

const MAX_SORTED_ACTIVITY_INDEX = 1000;

/**
 * Queries matching activities sorted strictly by displayed date descending,
 * hydrating depth-2 relations only for the requested page slice.
 */
export async function findSortedActivitiesPage(
  payload: Payload,
  {
    limit,
    page = 1,
    where,
  }: {
    limit: number;
    page?: number;
    where: Where;
  }
): Promise<PaginatedDocs<Activity>> {
  const safePage = Math.max(1, page);
  const safeLimit = Math.max(1, limit);

  const indexResult = await payload.find({
    collection: "activities",
    depth: 0,
    limit: MAX_SORTED_ACTIVITY_INDEX,
    overrideAccess: true,
    pagination: false,
    select: {
      finishedAt: true,
      publishedAt: true,
      startedAt: true,
    },
    where,
  });

  const sorted = sortActivitiesByDisplayDate(
    indexResult.docs as ActivityDateOrderInput[]
  );
  const totalDocs = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalDocs / safeLimit));
  const startIndex = (safePage - 1) * safeLimit;
  const pageIds = sorted
    .slice(startIndex, startIndex + safeLimit)
    .map((item) => item.id);

  let docs: Activity[] = [];
  if (pageIds.length > 0) {
    const hydrated = await payload.find({
      collection: "activities",
      depth: 2,
      limit: pageIds.length,
      overrideAccess: true,
      pagination: false,
      select: activitySummarySelect,
      where: {
        id: {
          in: pageIds,
        },
      },
    });
    const activities = hydrated.docs as Activity[];
    await hydrateReferenceImages(
      payload,
      activities.map((activity) => activity.reference)
    );
    const byId = new Map(activities.map((doc) => [doc.id, doc]));
    docs = pageIds
      .map((id) => byId.get(id))
      .filter((doc): doc is Activity => doc !== undefined);
  }

  return {
    docs,
    hasNextPage: safePage < totalPages,
    hasPrevPage: safePage > 1,
    limit: safeLimit,
    nextPage: safePage < totalPages ? safePage + 1 : null,
    page: safePage,
    pagingCounter: startIndex + 1,
    prevPage: safePage > 1 ? safePage - 1 : null,
    totalDocs,
    totalPages,
  };
}
