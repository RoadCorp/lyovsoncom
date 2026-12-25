import { cacheLife } from "next/cache";
import { cache } from "react";
import type { Activity } from "@/payload-types";
import { activitySummarySelect } from "@/utilities/activity-summary";
import { getActivityTypeLabel } from "@/utilities/activity-type";
import {
  publicActivitiesWhere,
  publishedPostsWhere,
} from "@/utilities/content-queries";
import {
  EMBEDDING_VECTOR_DIMENSIONS,
  generateEmbedding,
} from "@/utilities/generate-embedding";
import { hydrateReferenceImages } from "@/utilities/hydrate-reference-images";
import { formatMatchSummary, formatPlaceOrEventMeta } from "@/utilities/match";
import { getPayloadClient } from "@/utilities/payload-client";
import type { PostSummary } from "@/utilities/post-summary";
import { postSummarySelect } from "@/utilities/post-summary";
import { getReferenceMeta } from "@/utilities/reference-taxonomy";
import { activitiesRoute, activityRoute, postRoute } from "@/utilities/routes";
import { MAX_SEARCH_QUERY_LENGTH } from "./query";
import { parseHybridSearchRows } from "./rows";
import { hybridSearchSql } from "./sql";
import type {
  SearchOptions,
  SearchPreviewItem,
  SearchResponse,
  SearchResult,
} from "./types";

const SEARCH_WINDOW_MULTIPLIER = 2;

const MIN_SEARCH_LIMIT = 1;
const MAX_SEARCH_LIMIT = 50;

export type HydratedSearchItem =
  | { type: "activity"; data: Activity }
  | { type: "post"; data: PostSummary };

/**
 * True when a row matched by actual words or trigram similarity, rather than
 * semantic vector proximity alone.
 */
export function isDirectSearchMatch(
  result: Pick<SearchResult, "fts_rank" | "fuzzy_rank">
): boolean {
  return result.fts_rank !== null || result.fuzzy_rank !== null;
}

/** Splits ranked search rows into direct word/typo matches and semantic-only related matches. */
export function partitionSearchResults(results: readonly SearchResult[]): {
  direct: SearchResult[];
  related: SearchResult[];
} {
  const direct: SearchResult[] = [];
  const related: SearchResult[] = [];
  for (const result of results) {
    if (isDirectSearchMatch(result)) {
      direct.push(result);
    } else {
      related.push(result);
    }
  }
  return { direct, related };
}

export class SearchInputError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "SearchInputError";
    this.status = status;
  }
}

export function validateSearchInput(query: string | null, limit: number) {
  if (!query || query.trim().length === 0) {
    throw new SearchInputError("No search query provided");
  }

  if (query.trim().length > MAX_SEARCH_QUERY_LENGTH) {
    throw new SearchInputError(
      `Search query must be at most ${MAX_SEARCH_QUERY_LENGTH} characters`
    );
  }

  if (
    !Number.isInteger(limit) ||
    limit < MIN_SEARCH_LIMIT ||
    limit > MAX_SEARCH_LIMIT
  ) {
    throw new SearchInputError("Limit must be an integer between 1 and 50");
  }

  return query.trim();
}

function getSearchWindow(limit: number) {
  return limit * SEARCH_WINDOW_MULTIPLIER;
}

// Repeated queries reuse the embedding instead of another provider call.
// Failures are not cached, so a recovered provider is used on the next request.
async function getCachedQueryVector(normalizedQuery: string) {
  "use cache";
  cacheLife("search");

  const embeddingResult = await generateEmbedding(normalizedQuery);

  if (embeddingResult?.vector?.length !== EMBEDDING_VECTOR_DIMENSIONS) {
    throw new Error("Unexpected search embedding dimensions");
  }

  return `[${embeddingResult.vector.join(",")}]`;
}

/**
 * The query embedding, or null when the provider is unavailable. With a null
 * embedding the search SQL skips semantic ranking and still answers from
 * full-text and trigram matches.
 */
async function getSearchVectorString(query: string): Promise<string | null> {
  // Without a key there is nothing to call; skip it rather than throwing
  // inside the cached function, which Next logs as a render error.
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  try {
    return await getCachedQueryVector(
      query.toLowerCase().replace(/\s+/gu, " ")
    );
  } catch (error) {
    const payload = await getPayloadClient();
    payload.logger.warn({
      msg: "search.embedding.unavailable",
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

async function executeHybridSearch(
  query: string,
  limit: number,
  scopeUsername: string | null
): Promise<SearchResponse> {
  const payload = await getPayloadClient();
  const vectorString = await getSearchVectorString(query);
  const result = await payload.db.drizzle.execute(
    hybridSearchSql({
      query,
      vectorString,
      limit,
      matchWindow: getSearchWindow(limit),
      scopeUsername,
    })
  );

  return toSearchResponse(query, result.rows);
}

function toSearchResponse(
  query: string,
  rows: readonly Record<string, unknown>[]
): SearchResponse {
  const results = parseHybridSearchRows(rows);

  return {
    results,
    query,
    count: results.length,
  };
}

const runSearchForRequest = cache(executeHybridSearch);

export function runHybridSearch(
  rawQuery: string | null,
  { limit, scopeUsername }: SearchOptions
): Promise<SearchResponse> {
  const query = validateSearchInput(rawQuery, limit);
  const normalizedScope = scopeUsername?.trim().toLowerCase() || null;

  return runSearchForRequest(query, limit, normalizedScope);
}

export async function hydrateSearchResults(results: SearchResult[]) {
  if (results.length === 0) {
    return [];
  }

  const payload = await getPayloadClient();
  const postsResults = results.filter(
    (result) => result.collection === "posts"
  );
  const activitiesResults = results.filter(
    (result) => result.collection === "activities"
  );

  const [postsResponse, activitiesResponse] = await Promise.all([
    postsResults.length > 0
      ? payload.find({
          collection: "posts",
          where: {
            AND: [
              publishedPostsWhere(),
              {
                id: {
                  in: postsResults.map((result) => result.id),
                },
              },
            ],
          },
          // Post cards and previews never use second-level relations.
          depth: 1,
          pagination: false,
          select: postSummarySelect,
          limit: postsResults.length,
        })
      : Promise.resolve({ docs: [] as PostSummary[] }),
    activitiesResults.length > 0
      ? payload.find({
          collection: "activities",
          where: {
            AND: [
              publicActivitiesWhere(),
              {
                id: {
                  in: activitiesResults.map((result) => result.id),
                },
              },
            ],
          },
          depth: 2,
          pagination: false,
          select: activitySummarySelect,
          limit: activitiesResults.length,
          // Participants are Lyovsons (an auth collection); the where above
          // keeps this to published, public activities.
          overrideAccess: true,
        })
      : Promise.resolve({ docs: [] as Activity[] }),
  ]);

  await hydrateReferenceImages(
    payload,
    (activitiesResponse.docs as Activity[]).map(({ reference }) => reference)
  );

  const postsMap = new Map(
    (postsResponse.docs as PostSummary[]).map((post) => [post.id, post])
  );
  const activitiesMap = new Map(
    (activitiesResponse.docs as Activity[]).map((activity) => [
      activity.id,
      activity,
    ])
  );

  return results.flatMap<HydratedSearchItem>((result) => {
    if (result.collection === "posts") {
      const post = postsMap.get(result.id);
      return post ? [{ type: "post", data: post }] : [];
    }

    if (result.collection !== "activities") {
      return [];
    }

    const activity = activitiesMap.get(result.id);
    return activity ? [{ type: "activity", data: activity }] : [];
  });
}

function getSearchPreviewItem(
  item: HydratedSearchItem
): SearchPreviewItem | null {
  if (item.type === "post") {
    const postType = item.data.type ? item.data.type : "post";

    return {
      type: "post",
      href: postRoute(item.data.slug || "unknown"),
      title: item.data.title,
      subtitle: postType.charAt(0).toUpperCase() + postType.slice(1),
      description: item.data.description || null,
    };
  }

  const activityHref = activityRoute(item.data) || activitiesRoute();
  const activityTypeLabel = getActivityTypeLabel(item.data.activityType, {
    abandoned: item.data.abandoned,
    finishedAt: item.data.finishedAt,
  });
  const reference =
    typeof item.data.reference === "object" ? item.data.reference : null;
  const referenceTitle = reference?.title || "Activity";
  const kindLabel =
    reference?.type && reference.type !== "other"
      ? getReferenceMeta(reference.type).label
      : null;
  const subtitle = kindLabel
    ? `${activityTypeLabel} · ${kindLabel}`
    : `${activityTypeLabel} activity`;
  const description =
    formatMatchSummary(reference) ??
    formatPlaceOrEventMeta(reference) ??
    item.data.context?.trim() ??
    null;

  return {
    type: "activity",
    href: activityHref,
    title: referenceTitle,
    subtitle,
    description,
  };
}

export async function hydrateSearchPreviewItems(results: SearchResult[]) {
  const hydratedItems = await hydrateSearchResults(results);

  return hydratedItems.flatMap<SearchPreviewItem>((item) => {
    const previewItem = getSearchPreviewItem(item);
    return previewItem ? [previewItem] : [];
  });
}
