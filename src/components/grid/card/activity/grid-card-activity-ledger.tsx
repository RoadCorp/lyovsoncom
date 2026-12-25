import { ArrowRight } from "lucide-react";
import { GridCard } from "@/components/grid/card";
import {
  getActivityReferenceIcon,
  getActivityTypeIcon,
} from "@/components/grid/card/activity/shared";
import { GridCardSection } from "@/components/grid/card/section";
import { IntentLink } from "@/components/intent-link";
import { ActivitySeal, Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import type { ActivityFilterType } from "@/utilities/activity-type";
import {
  ACTIVITY_FILTER_SHORT_LABELS,
  ACTIVITY_FILTER_TYPES,
} from "@/utilities/activity-type";
import type {
  ActivityKindCounts,
  ActivityTypeCounts,
  ActivityYearCount,
} from "@/utilities/get-activity";
import type { ReferenceType } from "@/utilities/reference-taxonomy";
import {
  getReferenceKindSlug,
  getReferenceMeta,
  REFERENCE_TYPES,
} from "@/utilities/reference-taxonomy";
import {
  activitiesKindRoute,
  activitiesRoute,
  activitiesTypeRoute,
  activitiesYearRoute,
  referencesRoute,
  transitionTypes,
} from "@/utilities/routes";

export interface GridCardActivityLedgerProps {
  activeKind?: ReferenceType | null;
  activeType?: ActivityFilterType | null;
  activeYear?: number | null;
  baseHref?: string;
  className?: string;
  /** Legacy verb counts; used only when `kindCounts` is not passed. */
  counts?: ActivityTypeCounts;
  getKindHref?: (kindSlug: string) => string;
  getTypeHref?: (type: ActivityFilterType) => string;
  /** Primary reference-kind counts (Books, Movies, TV Shows, Matches, ...). */
  kindCounts?: ActivityKindCounts;
  /** Optional link to the `/references` directory in the card's footer. */
  showDirectoryLink?: boolean;
  /** Optional annual archive links (e.g. 2026, 2025). */
  years?: ActivityYearCount[];
}

const LEDGER_LAYOUTS: Record<number, string> = {
  2: "[--grid-internal-cols:2] g2:[--grid-internal-cols:1] g2:[--grid-internal-rows:2]",
  3: "[--grid-internal-cols:3] g2:[--grid-internal-cols:1] g2:[--grid-internal-rows:3]",
  4: "[--grid-internal-cols:4] g2:[--grid-internal-cols:2] g2:[--grid-internal-rows:2]",
  5: "[--grid-internal-cols:5] g2:[--grid-internal-cols:2] g2:[--grid-internal-rows:3]",
  6: "[--grid-internal-cols:6] g2:[--grid-internal-cols:2] g2:[--grid-internal-rows:3]",
};

function renderKindLedger({
  activeKind = null,
  activeType = null,
  activeYear = null,
  baseHref = activitiesRoute(),
  className,
  getKindHref = activitiesKindRoute,
  kindCounts,
  showDirectoryLink = true,
  years = [],
}: Required<Pick<GridCardActivityLedgerProps, "kindCounts">> &
  Omit<GridCardActivityLedgerProps, "kindCounts">) {
  const visibleKinds = REFERENCE_TYPES.filter(
    (type) => (kindCounts[type] ?? 0) > 0 || activeKind === type
  ).sort(
    (a, b) =>
      (kindCounts[b] ?? 0) - (kindCounts[a] ?? 0) ||
      REFERENCE_TYPES.indexOf(a) - REFERENCE_TYPES.indexOf(b)
  );

  if (visibleKinds.length < 2 && years.length < 2) {
    return null;
  }

  const isFiltered = Boolean(activeKind || activeType || activeYear);
  const useTwoColumns = visibleKinds.length >= 5;
  const visibleYears = years.slice(0, 4);

  return (
    <GridCard
      aria-label="Filter activities by kind"
      as="nav"
      className={cn("grid-card--phone-auto", className)}
      frameLabel={isFiltered ? "Browse · Filtered" : "Browse"}
    >
      <GridCardSection className="surface-rail-panel relative col-span-3 row-span-3 flex flex-col justify-between gap-3">
        <div
          className={cn(
            "grid flex-1 auto-rows-fr gap-1.5",
            useTwoColumns ? "grid-cols-2" : "grid-cols-1"
          )}
        >
          {visibleKinds.map((type) => {
            const Icon = getActivityReferenceIcon(type);
            const meta = getReferenceMeta(type);
            const count = kindCounts[type] ?? 0;
            const isActive = activeKind === type;
            const href = isActive
              ? baseHref
              : getKindHref(getReferenceKindSlug(type));

            return (
              <IntentLink
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "surface-row ui-interactive group relative flex items-center justify-between gap-1.5 px-2.5 py-2",
                  isActive && "activity-seal-panel--active"
                )}
                data-reference-tone={meta.tone}
                href={href}
                key={type}
                transitionTypes={[transitionTypes.section]}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <Icon
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0"
                    data-reference-tone={meta.tone}
                  />
                  <span
                    className="type-eyebrow truncate font-semibold"
                    data-reference-tone={meta.tone}
                  >
                    {meta.pluralLabel}
                  </span>
                </span>
                <span className="type-eyebrow tone-muted flex shrink-0 items-center gap-1">
                  {isActive ? (
                    <Lozenge className="ornament-gilt" size={5} />
                  ) : null}
                  <span className="tone-heading font-mono text-xs font-semibold tabular-nums">
                    {count}
                  </span>
                  {isActive ? (
                    <span className="sr-only">, show all activities</span>
                  ) : null}
                </span>
                <span
                  aria-hidden="true"
                  className="activity-spine"
                  data-reference-tone={meta.tone}
                />
              </IntentLink>
            );
          })}
        </div>

        {visibleYears.length > 1 || showDirectoryLink ? (
          <div className="hero-footer flex flex-wrap items-center justify-between gap-2 pt-2">
            {visibleYears.length > 1 ? (
              <ul className="flex flex-wrap items-center gap-x-2.5">
                {visibleYears.map(({ count, year }, index) => {
                  const isYearActive = activeYear === year;
                  return (
                    <li className="flex items-center gap-2.5" key={year}>
                      {index > 0 ? (
                        <Lozenge className="ornament-gilt" size={5} />
                      ) : null}
                      <IntentLink
                        aria-current={isYearActive ? "page" : undefined}
                        className={cn(
                          "ui-meta-link type-eyebrow tabular-nums",
                          isYearActive && "ornament-gilt font-semibold"
                        )}
                        href={
                          isYearActive ? baseHref : activitiesYearRoute(year)
                        }
                        title={`${year} (${count})`}
                        transitionTypes={[transitionTypes.section]}
                      >
                        <span>{year}</span>
                      </IntentLink>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <span />
            )}

            {showDirectoryLink ? (
              <IntentLink
                className="ui-meta-link type-eyebrow"
                href={referencesRoute()}
                transitionTypes={[transitionTypes.section]}
              >
                <span>All references</span>
                <ArrowRight aria-hidden="true" className="h-3 w-3" />
              </IntentLink>
            ) : null}
          </div>
        ) : null}
      </GridCardSection>
    </GridCard>
  );
}

export const GridCardActivityLedger = (props: GridCardActivityLedgerProps) => {
  if (props.kindCounts) {
    return renderKindLedger({ ...props, kindCounts: props.kindCounts });
  }

  const {
    activeType = null,
    baseHref = activitiesRoute(),
    className,
    counts,
    getTypeHref = activitiesTypeRoute,
  } = props;

  if (!counts) {
    return null;
  }

  const visibleTypes = ACTIVITY_FILTER_TYPES.filter(
    (type) => (counts[type] ?? 0) > 0 || activeType === type
  );
  if (visibleTypes.length < 2) {
    return null;
  }

  return (
    <GridCard
      aria-label="Filter activities by type"
      as="nav"
      className={cn(
        "g2:aspect-square g2:min-h-(--grid-card-1x1) aspect-auto min-h-0 [--grid-internal-rows:1]",
        LEDGER_LAYOUTS[visibleTypes.length],
        className
      )}
      frameLabel={activeType ? "Browse · Filtered" : "Browse"}
    >
      {visibleTypes.map((type) => {
        const Icon = getActivityTypeIcon(type);
        const label = ACTIVITY_FILTER_SHORT_LABELS[type];
        const count = counts[type] ?? 0;
        const isActive = activeType === type;
        const href = isActive ? baseHref : getTypeHref(type);

        return (
          <GridCardSection
            className={cn(
              "activity-seal-panel group ui-interactive relative flex items-center justify-center",
              isActive && "activity-seal-panel--active"
            )}
            data-activity-type={type}
            flush={true}
            key={type}
          >
            <IntentLink
              aria-current={isActive ? "page" : undefined}
              className="g2:p-3 flex h-full w-full items-center justify-center p-2"
              href={href}
              transitionTypes={[transitionTypes.section]}
            >
              <ActivitySeal
                activityType={type}
                count={count}
                icon={<Icon aria-hidden="true" className="h-5 w-5" />}
                label={label}
                sublabel={isActive ? "Show all" : undefined}
              />
            </IntentLink>
          </GridCardSection>
        );
      })}
    </GridCard>
  );
};
