import { cacheLife, cacheTag } from "next/cache";
import { References } from "@/collections/References";
import type { Activity, Media, Reference } from "@/payload-types";
import { sortActivitiesByDisplayDate } from "@/utilities/activity-sort";
import {
  publicActivitiesWhere,
  publishedPostsWhere,
} from "@/utilities/content-queries";
import { extractLexicalText } from "@/utilities/extract-lexical-text";
import { getPayloadClient } from "@/utilities/payload-client";
import type { PostSummary } from "@/utilities/post-summary";
import { findPostSummaries } from "@/utilities/post-summary";
import { publicContentSelect } from "@/utilities/public-content-select";

// A hub shows everything public that points at one reference. Real counts
// are a few per reference; the caps only bound a runaway page.
const MAX_HUB_ACTIVITIES = 100;
const MAX_HUB_POSTS = 50;

export interface ReferenceHub {
  activities: Activity[];
  /** For `series` hubs: part reference IDs that have at least one public activity. */
  loggedPartIds: number[];
  posts: PostSummary[];
  reference: Reference;
}

const JOIN_RELATION_KEYS = [
  "competitionMatches",
  "homeMatches",
  "awayMatches",
  "credited",
  "parts",
  "adaptations",
  "memberOf",
] as const;

function getJoinedReferenceDocs(reference: Reference): Reference[] {
  const joined: Reference[] = [];
  for (const key of JOIN_RELATION_KEYS) {
    const docs = reference[key]?.docs;
    if (!Array.isArray(docs)) {
      continue;
    }
    for (const item of docs) {
      if (typeof item === "object" && item !== null) {
        joined.push(item);
      }
    }
  }
  return joined;
}

/**
 * Payload join fields stop before populating nested `image` uploads on joined
 * references, leaving numeric media IDs that fall back to generic icons.
 * Batch-hydrate any numeric image IDs across join docs in one read.
 */
async function hydrateJoinedReferenceImages(
  payload: Awaited<ReturnType<typeof getPayloadClient>>,
  reference: Reference
): Promise<Reference> {
  const joinedDocs = getJoinedReferenceDocs(reference);
  const ids = [
    ...new Set(
      joinedDocs
        .map((item) => item.image)
        .filter((image): image is number => typeof image === "number")
    ),
  ];

  if (ids.length === 0) {
    return reference;
  }

  const { docs: mediaDocs } = await payload.find({
    collection: "media",
    depth: 0,
    limit: ids.length,
    pagination: false,
    where: { id: { in: ids } },
  });
  const mediaById = new Map<number, Media>(
    mediaDocs.map((media) => [media.id, media])
  );

  for (const item of joinedDocs) {
    if (typeof item.image === "number") {
      const hydrated = mediaById.get(item.image);
      if (hydrated) {
        item.image = hydrated;
      }
    }
  }

  return reference;
}

export async function getReferenceHub(
  slug: string
): Promise<ReferenceHub | null> {
  "use cache";
  // The hub renders references, activities and posts, so any of their
  // collection tags refreshes it.
  cacheTag("references");
  cacheTag(`reference-${slug}`);
  cacheTag("activities");
  cacheTag("posts");
  cacheLife("activities");

  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "references",
    // Linked references and their covers; parts also carry their place.
    depth: 2,
    limit: 1,
    pagination: false,
    populate: { references: { ...References.defaultPopulate, partOf: true } },
    where: { slug: { equals: slug } },
  });
  const reference = docs[0];
  if (!reference) {
    return null;
  }

  const partIds =
    reference.type === "series"
      ? (reference.parts?.docs ?? [])
          .map((doc) => (typeof doc === "object" ? doc?.id : doc))
          .filter((id): id is number => typeof id === "number")
      : [];

  const [hydratedReference, activities, posts, partActivities] =
    await Promise.all([
      hydrateJoinedReferenceImages(payload, reference),
      payload.find({
        collection: "activities",
        depth: 1,
        limit: MAX_HUB_ACTIVITIES,
        // Participants and reviewers are Lyovsons, which anonymous reads
        // can't populate; publicActivitiesWhere keeps private rows out.
        overrideAccess: true,
        pagination: false,
        select: publicContentSelect,
        sort: "-finishedAt",
        where: {
          ...publicActivitiesWhere(),
          reference: { equals: reference.id },
        },
      }),
      findPostSummaries(
        {
          ...publishedPostsWhere(),
          or: [
            { reference: { contains: reference.id } },
            { references: { contains: reference.id } },
          ],
        },
        { limit: MAX_HUB_POSTS }
      ),
      partIds.length > 0
        ? payload.find({
            collection: "activities",
            depth: 0,
            limit: partIds.length * 4,
            overrideAccess: false,
            pagination: false,
            select: { reference: true },
            where: {
              ...publicActivitiesWhere(),
              abandoned: { not_equals: true },
              reference: { in: partIds },
            },
          })
        : Promise.resolve({ docs: [] }),
    ]);

  const loggedPartIds = [
    ...new Set(
      partActivities.docs
        .map((activity) =>
          typeof activity.reference === "object"
            ? activity.reference?.id
            : activity.reference
        )
        .filter((id): id is number => typeof id === "number")
    ),
  ];

  return {
    activities: sortActivitiesByDisplayDate(activities.docs as Activity[]),
    loggedPartIds,
    posts: posts.docs,
    reference: hydratedReference,
  };
}

/** The reviews worth showing: those with a note or a rating. */
export function getShownReviews(activity: Activity) {
  return (activity.reviews ?? []).filter(
    (review) =>
      Boolean(review.note?.trim()) ||
      (review.rating !== null && review.rating !== undefined)
  );
}

/**
 * Search engines get a hub only when it shows the Lyovsons' own words: an
 * activity note or written review. Catalog facts and post cards alone stay
 * out of the index: a citing post shows only its card here, and the post
 * page is the one that should rank.
 */
export function hubHasOwnWords({ activities }: ReferenceHub) {
  return activities.some(
    (activity) =>
      Boolean(extractLexicalText(activity.notes).trim()) ||
      (activity.reviews ?? []).some((review) => Boolean(review.note?.trim()))
  );
}

/** Slugs of every reference, for static params and the sitemap. */
export async function getReferenceSlugs() {
  "use cache";
  // Creating a reference refreshes no tag; publishing what cites it does.
  cacheTag("references");
  cacheTag("activities");
  cacheTag("posts");
  cacheLife("static");

  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "references",
    depth: 0,
    limit: 1000,
    pagination: false,
    select: { slug: true, updatedAt: true },
  });
  return docs.filter(
    (doc): doc is typeof doc & { slug: string } => typeof doc.slug === "string"
  );
}

/** Every reference in the archive, populated with covers and match parties, for `/references`. */
export async function getReferencesDirectory(): Promise<Reference[]> {
  "use cache";
  cacheTag("references");
  cacheLife("activities");

  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "references",
    depth: 1,
    limit: 1000,
    pagination: false,
    sort: "title",
  });
  return docs.filter((doc): doc is Reference => Boolean(doc.slug));
}
