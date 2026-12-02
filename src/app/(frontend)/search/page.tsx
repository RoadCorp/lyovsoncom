import type { Metadata } from "next/types";
import { Suspense } from "react";
import { SkeletonGrid } from "@/components/grid";
import { LoadingTransition } from "@/components/loading-transition";
import { SearchPageContent } from "@/search/page-content";
import { MAX_SEARCH_QUERY_LENGTH, normalizeSearchQuery } from "@/search/query";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import {
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

export const prefetch = "partial";

interface Args {
  searchParams: Promise<{
    q?: string | string[];
  }>;
}

export default function SuspendedSearchPage({
  searchParams: searchParamsPromise,
}: Args) {
  return (
    <Suspense
      fallback={
        <LoadingTransition>
          <SkeletonGrid count={3} lead={true} />
        </LoadingTransition>
      }
    >
      <SearchPage searchParams={searchParamsPromise} />
    </Suspense>
  );
}

async function SearchPage({ searchParams: searchParamsPromise }: Args) {
  const { q: query } = await searchParamsPromise;

  return <SearchPageContent query={query} />;
}

export async function generateMetadata({
  searchParams: searchParamsPromise,
}: Args): Promise<Metadata> {
  const { q: query } = await searchParamsPromise;
  const normalizedQuery = normalizeSearchQuery(query);
  const isOverlong = normalizedQuery.length > MAX_SEARCH_QUERY_LENGTH;
  const displayQuery =
    normalizedQuery.length > 80
      ? `${normalizedQuery.slice(0, 78).trimEnd()}…`
      : normalizedQuery;

  let title = "Search";
  if (isOverlong) {
    title = "Query Too Long";
  } else if (displayQuery) {
    title = `Search results for “${displayQuery}”`;
  }

  let description = "Search for posts, articles, and content on Lyóvson.com";
  if (isOverlong) {
    description = `Search queries on Lyóvson.com must be ${MAX_SEARCH_QUERY_LENGTH} characters or fewer.`;
  } else if (displayQuery) {
    description = `Find posts, articles, and content related to “${displayQuery}” on Lyóvson.com`;
  }

  let ogTitle = "Search the Archive";
  if (isOverlong) {
    ogTitle = "Query Too Long";
  } else if (displayQuery) {
    ogTitle = `“${displayQuery}”`;
  }

  return buildSeoMetadata({
    title,
    description,
    canonicalPath: "/search",
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow: "Search",
        title: ogTitle,
        meta: "Essays, notes, reviews & activities",
      }),
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      alt: title,
    },
    robots: {
      index: !normalizedQuery,
      follow: true,
    },
  });
}
