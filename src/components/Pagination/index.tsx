import { ArrowLeft, ArrowRight } from "lucide-react";
import { ViewTransition } from "react";
import { AppLink } from "@/components/app-link";
import { GridCard, GridCardSection } from "@/components/grid";
import { EternityKnot, Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import { transitionTypes } from "@/utilities/routes";
import { getArchiveCardTransitionName } from "@/utilities/view-transitions";

interface PaginationProps {
  className?: string;
  getPageHref: (pageNumber: number) => string;
  /** Optional unit label paired with `totalItems`, e.g. "entries". */
  itemLabel?: string;
  page: number;
  /** Optional total item count shown in the rubric ("Page 1 of 4 · 78 entries"). */
  totalItems?: number;
  totalPages: number;
}

const MAX_PAGES_SHOWN = 7;

/** Every page up to seven; past that the ends, the current page's
    neighbours, and a gap wherever pages are left out. */
function getPageEntries(page: number, totalPages: number): (number | "gap")[] {
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);
  if (totalPages <= MAX_PAGES_SHOWN) {
    return pages;
  }
  const shown = pages.filter(
    (entry) =>
      entry === 1 || entry === totalPages || Math.abs(entry - page) <= 1
  );
  return shown.flatMap((entry, index) =>
    index > 0 && entry - shown[index - 1] > 1 ? ["gap", entry] : [entry]
  );
}

/**
 * Framed pagination ledger: the page rubric at top, centred buttons for only
 * the pages that exist (no empty wells), and Newer and Older beneath a
 * hairline. Content-sized on phones and a full square from g2, where it
 * fills the last cell of the listing's rows (POSTS_PER_PAGE).
 */
export function Pagination({
  className,
  getPageHref,
  itemLabel,
  page,
  totalItems,
  totalPages,
}: PaginationProps) {
  const hasPrev = page > 1;
  const hasNext = page < totalPages;
  const countText =
    typeof totalItems === "number" && itemLabel
      ? `${totalItems} ${itemLabel}`
      : null;

  return (
    <ViewTransition
      default="none"
      name={getArchiveCardTransitionName("pagination", getPageHref(1))}
      share="vt-anchor"
      update="vt-anchor"
    >
      <GridCard
        aria-label="Pagination"
        as="nav"
        className={cn(
          "g2:min-h-(--grid-card-1x1) w-(--grid-card-1x1)",
          className
        )}
        frameLabel="Pages"
        interactive={false}
        variant="content"
      >
        <GridCardSection className="surface-rail-panel pagination-ledger h-full">
          <p className="type-eyebrow flex flex-wrap items-center justify-center gap-2">
            <span className="card-eyebrow">
              Page {page} of {totalPages}
            </span>
            {countText ? (
              <>
                <Lozenge className="ornament-gilt" size={6} />
                <span className="tone-muted">{countText}</span>
              </>
            ) : null}
          </p>

          <div className="flex flex-1 flex-col items-center justify-center gap-4 py-2">
            <EternityKnot className="ornament-gilt" />
            <div className="pagination-pages">
              {getPageEntries(page, totalPages).map((pageNumber, index) => {
                if (pageNumber === "gap") {
                  return (
                    // biome-ignore lint/suspicious/noArrayIndexKey: a gap has no identity but its place.
                    <span aria-hidden="true" key={`gap-${index}`}>
                      …
                    </span>
                  );
                }
                const isCurrent = pageNumber === page;

                if (isCurrent) {
                  return (
                    <ViewTransition
                      default="none"
                      key={`page-${pageNumber}`}
                      name={getArchiveCardTransitionName(
                        "pagination-active",
                        getPageHref(1)
                      )}
                      share="vt-control"
                      update="vt-control"
                    >
                      <span
                        aria-current="page"
                        className="pagination-page pagination-current surface-emphasis"
                      >
                        {pageNumber}
                        <Lozenge
                          className="pagination-current-mark ornament-gilt"
                          size={5}
                        />
                      </span>
                    </ViewTransition>
                  );
                }

                return (
                  <AppLink
                    aria-label={`Page ${pageNumber}`}
                    className="pagination-page surface-row ui-interactive"
                    href={getPageHref(pageNumber)}
                    key={`page-${pageNumber}`}
                    pendingHintClassName="absolute top-1 left-1/2 -translate-x-1/2"
                    prefetch={null}
                    showPendingHint
                    transitionTypes={[
                      pageNumber < page
                        ? transitionTypes.paginationPrev
                        : transitionTypes.paginationNext,
                    ]}
                  >
                    {pageNumber}
                  </AppLink>
                );
              })}
            </div>
          </div>

          <div className="hero-footer flex items-center justify-between gap-3 pt-3">
            {hasPrev ? (
              <AppLink
                className="ui-meta-link type-eyebrow"
                href={getPageHref(page - 1)}
                prefetch={null}
                rel="prev"
                transitionTypes={[transitionTypes.paginationPrev]}
              >
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                <span>Newer</span>
              </AppLink>
            ) : (
              <span
                aria-disabled="true"
                className="tone-muted type-eyebrow inline-flex min-h-6 items-center gap-1.5 opacity-45"
              >
                <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                <span>Newer</span>
              </span>
            )}

            <Lozenge className="ornament-gilt shrink-0" size={6} />

            {hasNext ? (
              <AppLink
                className="ui-meta-link type-eyebrow"
                href={getPageHref(page + 1)}
                prefetch={null}
                rel="next"
                transitionTypes={[transitionTypes.paginationNext]}
              >
                <span>Older</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </AppLink>
            ) : (
              <span
                aria-disabled="true"
                className="tone-muted type-eyebrow inline-flex min-h-6 items-center gap-1.5 opacity-45"
              >
                <span>Older</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </span>
            )}
          </div>
        </GridCardSection>
      </GridCard>
    </ViewTransition>
  );
}
