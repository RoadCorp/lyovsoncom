import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import { Suspense } from "react";
import { SkeletonCard } from "@/components/grid";
import { LoadingTransition } from "@/components/loading-transition";
import { SearchPageContent } from "@/search/page-content";
import { MAX_SEARCH_QUERY_LENGTH, normalizeSearchQuery } from "@/search/query";
import { getLyovsonProfile } from "@/utilities/get-lyovson-profile";
import {
  buildLyovsonMetadata,
  buildLyovsonNotFoundMetadata,
} from "../_utilities/metadata";
import { getLyovsonStaticParams } from "../_utilities/static-params";

export const prefetch = "partial";

interface PageProps {
  params: Promise<{ lyovson: string }>;
  searchParams: Promise<{ q?: string | string[] }>;
}

export async function generateStaticParams() {
  return getLyovsonStaticParams();
}

export default function SuspendedLyovsonSearchPage({
  params,
  searchParams,
}: PageProps) {
  return (
    <Suspense
      fallback={
        <LoadingTransition>
          <SkeletonCard />
        </LoadingTransition>
      }
    >
      <LyovsonSearchPage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function LyovsonSearchPage({ params, searchParams }: PageProps) {
  const [{ lyovson: username }, { q: query }] = await Promise.all([
    params,
    searchParams,
  ]);
  const profile = await getLyovsonProfile(username);

  if (!profile) {
    return notFound();
  }

  return (
    <SearchPageContent
      query={query}
      scopeLabel={profile.name || username}
      scopeUsername={username}
    />
  );
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const [{ lyovson: username }, { q: query }] = await Promise.all([
    params,
    searchParams,
  ]);
  const profile = await getLyovsonProfile(username);

  if (!profile) {
    return buildLyovsonNotFoundMetadata();
  }

  const normalizedQuery = normalizeSearchQuery(query);
  const scopeLabel = profile.name || username;
  const isOverlong = normalizedQuery.length > MAX_SEARCH_QUERY_LENGTH;
  const displayQuery =
    normalizedQuery.length > 80
      ? `${normalizedQuery.slice(0, 78).trimEnd()}…`
      : normalizedQuery;

  let title = `${scopeLabel} Search`;
  if (isOverlong) {
    title = `${scopeLabel} Search: Query Too Long`;
  } else if (displayQuery) {
    title = `${scopeLabel} Search: “${displayQuery}”`;
  }

  let description = `Search posts and activities for ${scopeLabel}.`;
  if (isOverlong) {
    description = `Search queries must be ${MAX_SEARCH_QUERY_LENGTH} characters or fewer.`;
  } else if (displayQuery) {
    description = `Find posts and activities related to “${displayQuery}” for ${scopeLabel}.`;
  }

  return buildLyovsonMetadata({
    title,
    description,
    canonicalPath: `/${username}/search`,
    robots: {
      index: !normalizedQuery,
      follow: true,
    },
  });
}
