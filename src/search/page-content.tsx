import { connection } from "next/server";
import { ViewTransition } from "react";
import { ArchiveItems } from "@/components/archive-items";
import {
  GridCard,
  GridCardArchiveTitle,
  GridCardEmptyState,
  GridCardSection,
} from "@/components/grid";
import { LinkLine } from "@/components/link-line";
import { EternityKnot, Lozenge } from "@/components/ornaments";
import { ArchiveSearchForm } from "@/search/archive-search-form";
import { MAX_SEARCH_QUERY_LENGTH, normalizeSearchQuery } from "@/search/query";
import {
  hydrateSearchResults,
  partitionSearchResults,
  runHybridSearch,
  SearchInputError,
} from "@/search/service";
import { getPayloadClient } from "@/utilities/payload-client";
import {
  activitiesRoute,
  lyovsonActivitiesRoute,
  lyovsonPostsRoute,
  postsRoute,
  projectsRoute,
  searchHref,
  topicsRoute,
} from "@/utilities/routes";

const SEARCH_RESULTS_LIMIT = 12;
const SEARCH_FAILURE_STATUS = 500;

interface SearchPageContentProps {
  query: string | string[] | undefined;
  scopeLabel?: string;
  scopeUsername?: string | null;
}

interface SearchEmptyStateProps {
  description: string;
  eyebrow: string;
  query?: string;
  scopeLabel?: string;
  scopeUsername?: string | null;
  status?: string;
  title: string;
}

function getBrowseLinks(scopeUsername?: string | null, query?: string) {
  if (scopeUsername) {
    return [
      ...(query
        ? [{ href: searchHref(query), text: "Search all of Lyóvson.com" }]
        : []),
      { href: lyovsonPostsRoute(scopeUsername), text: "Posts" },
      { href: lyovsonActivitiesRoute(scopeUsername), text: "Activities" },
      { href: topicsRoute(), text: "Topics" },
    ];
  }

  return [
    { href: postsRoute(), text: "Posts" },
    { href: activitiesRoute(), text: "Activities" },
    { href: projectsRoute(), text: "Projects" },
    { href: topicsRoute(), text: "Topics" },
  ];
}

function SearchEmptyState({
  description,
  eyebrow,
  query,
  scopeLabel,
  scopeUsername,
  status,
  title,
}: SearchEmptyStateProps) {
  const isGlobal = !scopeUsername;
  const links = getBrowseLinks(scopeUsername, query);

  return (
    <GridCardEmptyState
      crest={isGlobal}
      description={
        <>
          {status ? (
            <p className="type-eyebrow" role="status">
              {status}
            </p>
          ) : null}
          <p>{description}</p>
        </>
      }
      eyebrow={eyebrow}
      headingId="archive-search-heading"
      slot={isGlobal ? "wideTop" : undefined}
      title={title}
      titleAs="h1"
      variant="content"
    >
      <ArchiveSearchForm
        initialQuery={query}
        scopeLabel={scopeLabel}
        scopeUsername={scopeUsername}
      />
      <div className="hero-footer mt-2 w-full max-w-md pt-4">
        <LinkLine label="Elsewhere in the archive" links={links} />
      </div>
    </GridCardEmptyState>
  );
}

function SearchRelatedHeading({ count }: { count: number }) {
  return (
    <GridCard interactive={false}>
      <GridCardSection className="surface-title-stage surface-plate col-span-full row-span-full flex flex-col items-center justify-center gap-3 text-center">
        <EternityKnot className="ornament-gilt" />
        <p className="card-eyebrow type-eyebrow">By meaning</p>
        <h2 className="tone-heading type-display">Related</h2>
        <p className="tone-muted max-w-[26ch] text-sm">
          Close in theme, without an exact word match.
        </p>
        <p className="type-eyebrow tone-muted flex items-center gap-2">
          <Lozenge className="ornament-gilt" size={6} />
          <span>{`${count} related`}</span>
          <Lozenge className="ornament-gilt" size={6} />
        </p>
      </GridCardSection>
    </GridCard>
  );
}

function formatResultCount(count: number, noun: "result" | "related result") {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

function formatSearchStatus(directCount: number, relatedCount: number) {
  if (directCount > 0 && relatedCount > 0) {
    return `${formatResultCount(directCount, "result")} · ${relatedCount} related`;
  }
  if (directCount > 0) {
    return formatResultCount(directCount, "result");
  }
  return formatResultCount(relatedCount, "related result");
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
  const eyebrow = `Search · ${scopeText}`;

  if (!normalizedQuery) {
    return (
      <SearchEmptyState
        description={
          scopeUsername
            ? `Search posts, notes, and logged books, films, music, and games for ${scopeText}.`
            : "Search essays, notes, reviews, and logged books, films, music, and games across the archive."
        }
        eyebrow={eyebrow}
        scopeUsername={scopeUsername}
        title="Search the Archive"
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
              ? `No posts or activities matched “${normalizedQuery}” for ${scopeText}.`
              : `No posts or activities matched “${normalizedQuery}”. Try another term or browse the archive.`
          }
          eyebrow={eyebrow}
          query={normalizedQuery}
          scopeLabel={scopeText}
          scopeUsername={scopeUsername}
          status="0 results"
          title="Nothing Found"
        />
      );
    }

    const { direct } = partitionSearchResults(searchResults.results);
    const directKeys = new Set(
      direct.map(
        (result) =>
          `${result.collection === "activities" ? "activity" : "post"}-${result.id}`
      )
    );
    const hydrated = await hydrateSearchResults(searchResults.results);

    if (hydrated.length === 0) {
      return (
        <SearchEmptyState
          description={
            scopeUsername
              ? `No public results matched “${normalizedQuery}” for ${scopeText}.`
              : `No public results matched “${normalizedQuery}”.`
          }
          eyebrow={eyebrow}
          query={normalizedQuery}
          scopeUsername={scopeUsername}
          status="0 results"
          title="Nothing Found"
        />
      );
    }

    const directItems = hydrated.filter((item) =>
      directKeys.has(`${item.type}-${item.data.id}`)
    );
    const relatedItems = hydrated.filter(
      (item) => !directKeys.has(`${item.type}-${item.data.id}`)
    );
    const primaryItems = directItems.length > 0 ? directItems : relatedItems;
    const secondaryRelated = directItems.length > 0 ? relatedItems : [];

    const headingQuery =
      normalizedQuery.length > 88
        ? `${normalizedQuery.slice(0, 86).trimEnd()}…`
        : normalizedQuery;

    return (
      <>
        <GridCardArchiveTitle
          announce={true}
          className="grid-width-3"
          crest={!scopeUsername}
          description={
            directItems.length === 0
              ? "No exact word matches — showing related entries by meaning."
              : undefined
          }
          eyebrow={eyebrow}
          headingId="archive-search-heading"
          slot={scopeUsername ? undefined : "wideTop"}
          status={formatSearchStatus(directItems.length, relatedItems.length)}
          title={
            <>
              <span className="sr-only">Search results for </span>
              <q
                className={
                  normalizedQuery.length > 48
                    ? "max-w-full text-xl break-words"
                    : "max-w-full break-words"
                }
              >
                {headingQuery}
              </q>
            </>
          }
        >
          <ArchiveSearchForm
            initialQuery={normalizedQuery}
            scopeLabel={scopeText}
            scopeUsername={scopeUsername}
          />
        </GridCardArchiveTitle>
        <ArchiveItems items={primaryItems} lead={false} />
        {secondaryRelated.length > 0 ? (
          <>
            <SearchRelatedHeading count={secondaryRelated.length} />
            <ArchiveItems items={secondaryRelated} lead={false} />
          </>
        ) : null}
      </>
    );
  } catch (error) {
    if (
      error instanceof SearchInputError &&
      error.status < SEARCH_FAILURE_STATUS
    ) {
      return (
        <SearchEmptyState
          description={`${error.message}. Shorten your search terms and try again.`}
          eyebrow={eyebrow}
          query={normalizedQuery.slice(0, MAX_SEARCH_QUERY_LENGTH)}
          scopeLabel={scopeText}
          scopeUsername={scopeUsername}
          status="Invalid query"
          title="Query Too Long"
        />
      );
    }

    await logSearchPageFailure(normalizedQuery, scopeUsername, error);

    return (
      <SearchEmptyState
        description="Search is temporarily unavailable. Please try again in a moment."
        eyebrow={eyebrow}
        scopeUsername={scopeUsername}
        status="Search unavailable"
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
