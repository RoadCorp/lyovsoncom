import type { Metadata } from "next/types";
import { Suspense } from "react";
import { SkeletonGrid } from "@/components/grid";
import { LoadingTransition } from "@/components/loading-transition";
import { SearchPageContent } from "@/search/page-content";
import { normalizeSearchQuery } from "@/search/query";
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

  const title = normalizedQuery
    ? `Search results for "${normalizedQuery}"`
    : "Search";

  const description = normalizedQuery
    ? `Find posts, articles, and content related to "${normalizedQuery}" on Lyóvson.com`
    : "Search for posts, articles, and content on Lyóvson.com";

  return buildSeoMetadata({
    title,
    description,
    canonicalPath: "/search",
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow: "Search",
        title: normalizedQuery ? `"${normalizedQuery}"` : "Search the Archive",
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
