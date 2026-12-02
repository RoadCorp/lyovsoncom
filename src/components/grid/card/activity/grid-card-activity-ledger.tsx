import { GridCard } from "@/components/grid/card";
import { getActivityTypeIcon } from "@/components/grid/card/activity/shared";
import { GridCardSection } from "@/components/grid/card/section";
import { IntentLink } from "@/components/intent-link";
import { ActivitySeal } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import type { ActivityFilterType } from "@/utilities/activity-type";
import {
  ACTIVITY_FILTER_SHORT_LABELS,
  ACTIVITY_FILTER_TYPES,
} from "@/utilities/activity-type";
import type { ActivityTypeCounts } from "@/utilities/get-activity";
import {
  activitiesRoute,
  activitiesTypeRoute,
  transitionTypes,
} from "@/utilities/routes";

export interface GridCardActivityLedgerProps {
  activeType?: ActivityFilterType | null;
  baseHref?: string;
  className?: string;
  counts: ActivityTypeCounts;
  getTypeHref?: (type: ActivityFilterType) => string;
}

/**
 * The ledger's tiles, by how many types it shows: below g2 one compact
 * strip, so the first entry stays on a phone's first screen; from g2 a 1×1
 * card, two by two for four types and stacked for fewer.
 */
const LEDGER_LAYOUTS: Record<number, string> = {
  2: "[--grid-internal-cols:2] g2:[--grid-internal-cols:1] g2:[--grid-internal-rows:2]",
  3: "[--grid-internal-cols:3] g2:[--grid-internal-cols:1] g2:[--grid-internal-rows:3]",
  4: "[--grid-internal-cols:4] g2:[--grid-internal-cols:2] g2:[--grid-internal-rows:2]",
  5: "[--grid-internal-cols:5] g2:[--grid-internal-cols:2] g2:[--grid-internal-rows:3]",
  6: "[--grid-internal-cols:6] g2:[--grid-internal-cols:2] g2:[--grid-internal-rows:3]",
};

export const GridCardActivityLedger = ({
  activeType = null,
  baseHref = activitiesRoute(),
  className,
  counts,
  getTypeHref = activitiesTypeRoute,
}: GridCardActivityLedgerProps) => {
  // Like the post formats card, a type with nothing logged has no filter: a
  // tile leading to an empty page is noise, and a faded label fails contrast.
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
      frameLabel={activeType ? "Ledger · Filtered" : "Ledger"}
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
              aria-label={
                isActive
                  ? `Showing ${label} (${count}). Click to show all activities`
                  : `Filter by ${label} (${count})`
              }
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
