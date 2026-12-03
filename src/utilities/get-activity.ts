import { cacheLife, cacheTag } from "next/cache";
import type { PaginatedDocs, Where } from "payload";
import type { Activity } from "@/payload-types";
import { ACTIVITY_PREVIEW_LIMIT } from "@/utilities/activity-preview";
import { findSortedActivitiesPage } from "@/utilities/activity-sort";
import { activitySummarySelect } from "@/utilities/activity-summary";
import type { ActivityFilterType } from "@/utilities/activity-type";
import { ACTIVITY_FILTER_TYPES } from "@/utilities/activity-type";
import {
  lyovsonActivitiesWhere,
  publicActivitiesWhere,
} from "@/utilities/content-queries";
import { getLyovsonProfile } from "@/utilities/get-lyovson-profile";
import { getPayloadClient } from "@/utilities/payload-client";
import type { ReferenceType } from "@/utilities/reference-taxonomy";
import { getActivityDateSlug, getActivityDateValue } from "@/utilities/routes";

export async function getActivityByDateAndSlug(
  date: string,
  slug: string
): Promise<Activity | null> {
  "use cache";

  if (!(date && slug)) {
    return null;
  }

  const fullPath = `${date}/${slug}`;

  cacheTag("activities");
  cacheTag(`activity-${fullPath}`);
  cacheLife("activities");

  const payload = await getPayloadClient();
  const response = await payload.find({
    collection: "activities",
    select: activitySummarySelect,
    overrideAccess: true,
    where: {
      ...publicActivitiesWhere(),
      slug: {
        equals: slug,
      },
    },
    limit: 50,
    depth: 1,
  });

  const matchingActivity = response.docs.find(
    (activity) => getActivityDateSlug(activity as Activity) === date
  );

  return (matchingActivity as Activity) || null;
}

export async function getOngoingActivities(): Promise<Activity[]> {
  "use cache";
  cacheTag("activities");
  cacheLife("activities");

  const payload = await getPayloadClient();
  const result = await findSortedActivitiesPage(payload, {
    limit: 24,
    page: 1,
    where: {
      ...publicActivitiesWhere(),
      abandoned: {
        not_equals: true,
      },
      finishedAt: {
        exists: false,
      },
    },
  });

  return result.docs;
}

export async function getLatestActivities(
  limit = 12
): Promise<PaginatedDocs<Activity>> {
  "use cache";
  cacheTag("activities");
  cacheTag("homepage");
  cacheLife("activities");

  const payload = await getPayloadClient();
  return findSortedActivitiesPage(payload, {
    limit,
    page: 1,
    where: publicActivitiesWhere(),
  });
}

export async function getLatestLyovsonActivities(
  username: string,
  limit = ACTIVITY_PREVIEW_LIMIT
): Promise<Activity[]> {
  "use cache";
  cacheTag("activities");
  cacheTag("lyovsons");
  cacheTag(`lyovson-${username}`);
  cacheTag(`lyovson-${username}-activities`);
  cacheLife("activities");

  const user = await getLyovsonProfile(username);
  if (!user) {
    return [];
  }

  const payload = await getPayloadClient();
  const result = await findSortedActivitiesPage(payload, {
    limit,
    page: 1,
    where: lyovsonActivitiesWhere(user.id),
  });

  return result.docs;
}

export async function getPaginatedActivities(
  pageNumber: number,
  limit = 12
): Promise<PaginatedDocs<Activity>> {
  "use cache";
  cacheTag("activities");
  cacheTag(`activities-page-${pageNumber}`);
  cacheLife("activities");

  const payload = await getPayloadClient();
  return findSortedActivitiesPage(payload, {
    limit,
    page: pageNumber,
    where: publicActivitiesWhere(),
  });
}

export async function getActivityCount() {
  "use cache";
  cacheTag("activities");
  cacheTag("activity-count");
  cacheLife("activities");

  const payload = await getPayloadClient();
  return await payload.count({
    collection: "activities",
    overrideAccess: false,
    where: publicActivitiesWhere(),
  });
}

export type ActivityTypeCounts = Record<ActivityFilterType, number>;

export async function getActivityTypeCounts(): Promise<ActivityTypeCounts> {
  "use cache";
  cacheTag("activities");
  cacheTag("activity-count");
  cacheLife("activities");

  const payload = await getPayloadClient();
  const entries = await Promise.all(
    ACTIVITY_FILTER_TYPES.map(async (activityType) => {
      const result = await payload.count({
        collection: "activities",
        overrideAccess: false,
        where: {
          ...publicActivitiesWhere(),
          activityType: {
            equals: activityType,
          },
        },
      });
      return [activityType, result.totalDocs] as const;
    })
  );

  return Object.fromEntries(entries) as ActivityTypeCounts;
}

export async function getActivitiesByType(
  activityType: ActivityFilterType,
  pageNumber = 1,
  limit = 12
): Promise<PaginatedDocs<Activity>> {
  "use cache";
  cacheTag("activities");
  cacheTag(`activities-type-${activityType}`);
  cacheTag(`activities-type-${activityType}-page-${pageNumber}`);
  cacheLife("activities");

  const payload = await getPayloadClient();
  return findSortedActivitiesPage(payload, {
    limit,
    page: pageNumber,
    where: {
      ...publicActivitiesWhere(),
      activityType: {
        equals: activityType,
      },
    },
  });
}

export async function getLyovsonActivityTypeCounts(
  username: string
): Promise<ActivityTypeCounts | null> {
  "use cache";
  cacheTag("activities");
  cacheTag("lyovsons");
  cacheTag(`lyovson-${username}`);
  cacheTag(`lyovson-${username}-activities`);
  cacheLife("activities");

  const user = await getLyovsonProfile(username);
  if (!user) {
    return null;
  }

  const payload = await getPayloadClient();
  const entries = await Promise.all(
    ACTIVITY_FILTER_TYPES.map(async (activityType) => {
      const result = await payload.count({
        collection: "activities",
        overrideAccess: true,
        where: {
          ...lyovsonActivitiesWhere(user.id),
          activityType: {
            equals: activityType,
          },
        },
      });
      return [activityType, result.totalDocs] as const;
    })
  );

  return Object.fromEntries(entries) as ActivityTypeCounts;
}

export async function getLyovsonActivitiesByType(
  username: string,
  activityType: ActivityFilterType,
  pageNumber = 1,
  limit = 12
): Promise<PaginatedDocs<Activity> | null> {
  "use cache";
  cacheTag("activities");
  cacheTag("lyovsons");
  cacheTag(`lyovson-${username}`);
  cacheTag(`lyovson-${username}-activities`);
  cacheTag(`lyovson-${username}-activities-type-${activityType}`);
  cacheLife("activities");

  const user = await getLyovsonProfile(username);
  if (!user) {
    return null;
  }

  const payload = await getPayloadClient();
  return findSortedActivitiesPage(payload, {
    limit,
    page: pageNumber,
    where: {
      ...lyovsonActivitiesWhere(user.id),
      activityType: {
        equals: activityType,
      },
    },
  });
}

export type ActivityKindCounts = Partial<Record<ReferenceType, number>>;

async function countActivitiesByKindWhere(
  where: Where,
  overrideAccess: boolean
): Promise<ActivityKindCounts> {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "activities",
    depth: 1,
    limit: 2000,
    overrideAccess,
    pagination: false,
    populate: { references: { type: true } },
    select: { reference: true },
    where,
  });

  const counts: ActivityKindCounts = {};
  for (const doc of docs) {
    const type =
      typeof doc.reference === "object" && doc.reference?.type
        ? doc.reference.type
        : null;
    if (type) {
      counts[type] = (counts[type] ?? 0) + 1;
    }
  }
  return counts;
}

export async function getActivityKindCounts(): Promise<ActivityKindCounts> {
  "use cache";
  cacheTag("activities");
  cacheTag("references");
  cacheTag("activity-count");
  cacheLife("activities");

  return await countActivitiesByKindWhere(publicActivitiesWhere(), false);
}

export async function getActivitiesByKind(
  kind: ReferenceType,
  pageNumber = 1,
  limit = 12
): Promise<PaginatedDocs<Activity>> {
  "use cache";
  cacheTag("activities");
  cacheTag("references");
  cacheTag(`activities-kind-${kind}`);
  cacheTag(`activities-kind-${kind}-page-${pageNumber}`);
  cacheLife("activities");

  const payload = await getPayloadClient();
  return findSortedActivitiesPage(payload, {
    limit,
    page: pageNumber,
    where: {
      ...publicActivitiesWhere(),
      "reference.type": {
        equals: kind,
      },
    },
  });
}

export async function getLyovsonActivityKindCounts(
  username: string
): Promise<ActivityKindCounts | null> {
  "use cache";
  cacheTag("activities");
  cacheTag("references");
  cacheTag("lyovsons");
  cacheTag(`lyovson-${username}`);
  cacheTag(`lyovson-${username}-activities`);
  cacheLife("activities");

  const user = await getLyovsonProfile(username);
  if (!user) {
    return null;
  }

  return await countActivitiesByKindWhere(
    lyovsonActivitiesWhere(user.id),
    true
  );
}

export async function getLyovsonActivitiesByKind(
  username: string,
  kind: ReferenceType,
  pageNumber = 1,
  limit = 12
): Promise<PaginatedDocs<Activity> | null> {
  "use cache";
  cacheTag("activities");
  cacheTag("references");
  cacheTag("lyovsons");
  cacheTag(`lyovson-${username}`);
  cacheTag(`lyovson-${username}-activities`);
  cacheTag(`lyovson-${username}-activities-kind-${kind}`);
  cacheLife("activities");

  const user = await getLyovsonProfile(username);
  if (!user) {
    return null;
  }

  const payload = await getPayloadClient();
  return findSortedActivitiesPage(payload, {
    limit,
    page: pageNumber,
    where: {
      ...lyovsonActivitiesWhere(user.id),
      "reference.type": {
        equals: kind,
      },
    },
  });
}

export interface ActivityYearCount {
  count: number;
  year: number;
}

function getActivityDisplayYear(
  activity: Pick<
    Activity,
    "createdAt" | "finishedAt" | "publishedAt" | "startedAt"
  >
): number | null {
  const raw = getActivityDateValue(activity);
  if (!raw) {
    return null;
  }
  const year = new Date(raw).getUTCFullYear();
  return Number.isFinite(year) ? year : null;
}

export async function getActivityYearCounts(): Promise<ActivityYearCount[]> {
  "use cache";
  cacheTag("activities");
  cacheTag("activity-count");
  cacheLife("activities");

  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "activities",
    depth: 0,
    limit: 2000,
    overrideAccess: false,
    pagination: false,
    select: {
      createdAt: true,
      finishedAt: true,
      publishedAt: true,
      startedAt: true,
    },
    where: publicActivitiesWhere(),
  });

  const counts = new Map<number, number>();
  for (const doc of docs) {
    const year = getActivityDisplayYear(doc);
    if (year !== null) {
      counts.set(year, (counts.get(year) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([year, count]) => ({ count, year }))
    .sort((a, b) => b.year - a.year);
}

export async function getActivitiesByYear(
  year: number,
  pageNumber = 1,
  limit = 12
): Promise<PaginatedDocs<Activity>> {
  "use cache";
  cacheTag("activities");
  cacheTag(`activities-year-${year}`);
  cacheTag(`activities-year-${year}-page-${pageNumber}`);
  cacheLife("activities");

  const start = `${year}-01-01T00:00:00.000Z`;
  const end = `${year + 1}-01-01T00:00:00.000Z`;
  const payload = await getPayloadClient();

  const matching = await findSortedActivitiesPage(payload, {
    limit: 500,
    page: 1,
    where: {
      ...publicActivitiesWhere(),
      or: [
        {
          finishedAt: {
            greater_than_equal: start,
            less_than: end,
          },
        },
        {
          and: [
            { finishedAt: { exists: false } },
            {
              startedAt: {
                greater_than_equal: start,
                less_than: end,
              },
            },
          ],
        },
        {
          and: [
            { finishedAt: { exists: false } },
            { startedAt: { exists: false } },
            {
              publishedAt: {
                greater_than_equal: start,
                less_than: end,
              },
            },
          ],
        },
      ],
    },
  });

  const filtered = matching.docs.filter(
    (doc) => getActivityDisplayYear(doc) === year
  );
  const totalDocs = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalDocs / limit));
  const safePage = Math.max(1, pageNumber);
  const offset = (safePage - 1) * limit;
  const docs = filtered.slice(offset, offset + limit);

  return {
    docs,
    hasNextPage: safePage < totalPages,
    hasPrevPage: safePage > 1,
    limit,
    nextPage: safePage < totalPages ? safePage + 1 : null,
    page: safePage,
    pagingCounter: offset + 1,
    prevPage: safePage > 1 ? safePage - 1 : null,
    totalDocs,
    totalPages,
  };
}
