import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import type { GridSlot } from "@/components/grid/layout";
import { GRID_HERO_PANELS, GRID_SLOTS } from "@/components/grid/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/*
 * Destination-shaped fallbacks for detail routes. Each one mirrors the
 * placement of the page it stands in for via shared `GRID_SLOTS`, and the
 * route's loading.tsx and its PublicPageBoundary render the same one, so
 * nothing jumps when the route fallback hands over to the page's own fallback.
 */

const PROSE_LINE_WIDTHS = [
  "w-full",
  "w-11/12",
  "w-full",
  "w-4/5",
  "w-full",
  "w-10/12",
  "w-3/5",
] as const;

function ProseLines({ count = PROSE_LINE_WIDTHS.length }: { count?: number }) {
  return PROSE_LINE_WIDTHS.slice(0, count).map((width) => (
    <Skeleton className={cn("surface-chip h-4", width)} key={width} />
  ));
}

function TitleLines() {
  return (
    <>
      <Skeleton className="surface-chip h-7 w-4/5" />
      <Skeleton className="surface-chip h-7 w-3/5" />
    </>
  );
}

export function WideHeroSkeleton() {
  return (
    <GridCard className="surface-card-loading" slot="hero">
      <GridCardSection className={GRID_HERO_PANELS.media} flush={true}>
        <Skeleton className="surface-chip h-full w-full" />
      </GridCardSection>
      <GridCardSection
        className={cn(
          "surface-title-stage flex flex-col items-center justify-center gap-3",
          GRID_HERO_PANELS.stage
        )}
      >
        <TitleLines />
        <div className="mt-2 flex w-full flex-col gap-2">
          <ProseLines count={3} />
        </div>
      </GridCardSection>
    </GridCard>
  );
}

function BodySkeleton({
  className,
  slot,
}: {
  className?: string;
  slot?: GridSlot;
}) {
  return (
    <GridCard
      className={cn("surface-card-loading h-(--grid-card-1x1)", className)}
      interactive={false}
      slot={slot}
      variant="content"
    >
      <GridCardSection className="flex flex-col gap-3">
        <ProseLines />
        <div className="h-2" />
        <ProseLines count={4} />
      </GridCardSection>
    </GridCard>
  );
}

/** A reference's entry (GridCardActivityEntry): label line, centre, byline. */
function EntryCardSkeleton({ slot }: { slot: GridSlot }) {
  return (
    <GridCard
      className="surface-card-loading g2:min-h-(--grid-card-1x1) min-h-72"
      slot={slot}
      variant="content"
    >
      <GridCardSection className="flex h-full flex-col gap-3">
        <div className="flex justify-between">
          <Skeleton className="surface-chip h-3 w-16" />
          <Skeleton className="surface-chip h-3 w-20" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <TitleLines />
        </div>
        <Skeleton className="surface-chip mx-auto h-3 w-1/3" />
      </GridCardSection>
    </GridCard>
  );
}

export function PostDetailSkeleton() {
  return (
    <>
      <WideHeroSkeleton />
      <BodySkeleton slot="bodyBelowHero" />
    </>
  );
}

export function ReferenceDetailSkeleton() {
  return (
    <>
      <WideHeroSkeleton />
      <EntryCardSkeleton slot="referenceFirstEntry" />
      <BodySkeleton className="g2:col-start-2 g3:col-start-2 g2:col-end-3 g3:col-end-3 col-start-1 col-end-2" />
    </>
  );
}

/** A title plate's shape: the knot, eyebrow, title and status lines. */
function TitlePlateSkeleton({
  className,
  slot,
}: {
  className?: string;
  slot?: GridSlot;
}) {
  return (
    <GridCard
      className={cn("surface-card-loading", className)}
      interactive={false}
      slot={slot}
      variant="content"
    >
      <GridCardSection className="surface-title-stage flex flex-col items-center justify-center gap-3">
        <Skeleton className="surface-chip h-3 w-20" />
        <Skeleton className="surface-chip h-8 w-3/5" />
        <Skeleton className="surface-chip h-4 w-4/5" />
        <Skeleton className="surface-chip h-3 w-24" />
      </GridCardSection>
    </GridCard>
  );
}

/** A square card of text on one well: a label, a title and lines. */
function TextCardSkeleton() {
  return (
    <GridCard className="surface-card-loading" interactive={false}>
      <GridCardSection className="col-span-full row-span-full flex flex-col justify-center gap-3">
        <Skeleton className="surface-chip h-3 w-1/3" />
        <Skeleton className="surface-chip h-6 w-3/4" />
        <ProseLines count={4} />
      </GridCardSection>
    </GridCard>
  );
}

const TEXT_CARD_KEYS = ["first", "second", "third"] as const;

/** A page of its own (about, now, contact): its hero, then text cards. */
export function PageSkeleton() {
  return (
    <>
      <WideHeroSkeleton />
      {TEXT_CARD_KEYS.map((key) => (
        <TextCardSkeleton key={key} />
      ))}
    </>
  );
}

/** An index (topics): its title plate beside the nav, then index cards. */
export function IndexSkeleton() {
  return (
    <>
      <TitlePlateSkeleton className="g2:min-h-(--grid-card-1x1)" />
      {TEXT_CARD_KEYS.map((key) => (
        <TextCardSkeleton key={key} />
      ))}
    </>
  );
}

/** A document page: its title plate, contents and text, as GRID_SLOTS.doc*. */
export function DocumentSkeleton() {
  return (
    <>
      <TitlePlateSkeleton slot="docTitle" />
      <GridCard
        className="surface-card-loading"
        interactive={false}
        slot="docRail"
        variant="content"
      >
        <GridCardSection className="surface-rail-panel flex flex-col gap-3">
          <ProseLines count={4} />
        </GridCardSection>
      </GridCard>
      <div className={GRID_SLOTS.docBody}>
        <BodySkeleton />
      </div>
    </>
  );
}

/** A profile's bio or contact page, under the profile card. */
export function ProfilePageSkeleton() {
  return (
    <>
      <TitlePlateSkeleton slot="profilePlate" />
      <BodySkeleton slot="profileBody" />
    </>
  );
}
