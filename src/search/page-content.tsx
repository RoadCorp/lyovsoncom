import { connection } from "next/server";
import { ViewTransition } from "react";
import { ArchiveItems } from "@/components/archive-items";
import { GridCardArchiveTitle, GridCardEmptyState } from "@/components/grid";
import { normalizeSearchQuery } from "@/search/query";
import {
  hydrateSearchResults,
  runHybridSearch,
  SearchInputError,
} from "@/search/service";
import { getPayloadClient } from "@/utilities/payload-client";

const SEARCH_RESULTS_LIMIT = 12;
const SEARCH_FAILURE_STATUS = 500;

interface SearchPageContentProps {
  query: string | string[] | undefined;
  scopeLabel?: string;
  scopeUsername?: string | null;
}

interface SearchEmptyStateProps {
  description: string;
  heading: string;
  title: string;
}

function SearchEmptyState({
  description,
  heading,
  title,
}: SearchEmptyStateProps) {
  return (
    <>
      <h1 className="sr-only">{heading}</h1>
      <p className="sr-only" role="status">
        {title}. {description}
      </p>
      <GridCardEmptyState description={description} title={title} />
    </>
  );
}

async function logSearchPageFailure(
  query: string,
  scopeUsername: string | null | undefined,
  error: unknown
) {
  try {
    const payload = await getPayloadClient();

    payload.logger.error({
      msg: "app.search.page.failed",
      query,
      queryLength: query.length,
      scopeUsername: scopeUsername || null,
      error: error instanceof Error ? error.message : String(error),
    });
  } catch {
    // Logging failures should never replace the original empty/error UI.
  }
}

function getScopeText(
  scopeLabel: string | undefined,
  scopeUsername?: string | null
) {
  if (!scopeUsername) {
    return "Lyóvson.com";
  }

  return scopeLabel || scopeUsername;
}

async function SearchResults({
  query,
  scopeLabel,
  scopeUsername,
}: SearchPageContentProps) {
  const normalizedQuery = normalizeSearchQuery(query);
  const scopeText = getScopeText(scopeLabel, scopeUsername);
  const headingText = normalizedQuery
    ? `Search Results for "${normalizedQuery}"`
    : "Search";

  if (!normalizedQuery) {
    return (
      <SearchEmptyState
        description={
          scopeUsername
            ? `Use the search box to find posts and activities for ${scopeText}.`
            : "Use the search box to find posts and activities across Lyóvson.com."
        }
        heading={headingText}
        title="Search the Site"
      />
    );
  }

  // Results are uncached database reads: run them per request, not in the
  // runtime prefetch prerender, where pg's SCRAM nonce (randomBytes) is
  // reported as an unstable value.
  await connection();

  try {
    const searchResults = await runHybridSearch(normalizedQuery, {
      limit: SEARCH_RESULTS_LIMIT,
      scopeUsername,
    });

    if (searchResults.results.length === 0) {
      return (
        <SearchEmptyState
          description={
            scopeUsername
              ? `No posts or activities matched "${normalizedQuery}" for ${scopeText}.`
              : `No posts or activities matched "${normalizedQuery}".`
          }
          heading={headingText}
          title="No Results Found"
        />
      );
    }

    const sortedItems = await hydrateSearchResults(searchResults.results);

    if (sortedItems.length === 0) {
      return (
        <SearchEmptyState
          description={
            scopeUsername
              ? `No public results matched "${normalizedQuery}" for ${scopeText}.`
              : `No public results matched "${normalizedQuery}".`
          }
          heading={headingText}
          title="No Results Found"
        />
      );
    }

    return (
      <>
        <GridCardArchiveTitle
          announce={true}
          eyebrow={`Search · ${scopeText}`}
          status={`${sortedItems.length} ${sortedItems.length === 1 ? "result" : "results"}`}
          title={
            <>
              <span className="sr-only">Search results for </span>
              <q>{normalizedQuery}</q>
            </>
          }
        />
        <ArchiveItems items={sortedItems} lead={!scopeUsername} />
      </>
    );
  } catch (error) {
    if (
      error instanceof SearchInputError &&
      error.status < SEARCH_FAILURE_STATUS
    ) {
      return (
        <SearchEmptyState
          description={
            scopeUsername
              ? `No posts or activities matched "${normalizedQuery}" for ${scopeText}.`
              : `No posts or activities matched "${normalizedQuery}".`
          }
          heading={headingText}
          title="No Results Found"
        />
      );
    }

    await logSearchPageFailure(normalizedQuery, scopeUsername, error);

    return (
      <SearchEmptyState
        description="Search is temporarily unavailable. Please try again in a moment."
        heading={headingText}
        title="Search Unavailable"
      />
    );
  }
}

export function SearchPageContent(props: SearchPageContentProps) {
  const resultKey = `${props.scopeUsername || "global"}:${normalizeSearchQuery(props.query)}`;
  return (
    <ViewTransition
      default="none"
      enter="vt-enter"
      exit="vt-exit"
      key={resultKey}
      name="search-results"
      share="vt-content"
      update="vt-content"
    >
      <SearchResults {...props} />
    </ViewTransition>
  );
}
