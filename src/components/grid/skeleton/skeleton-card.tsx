import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_LEAD_PANELS } from "@/components/grid/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** An archive card's shape (GridCardCaptioned): picture, then caption. */
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <GridCard
      className={cn("surface-card-loading grid-card--captioned", className)}
    >
      <GridCardSection className="card-caption-media" flush={true}>
        <Skeleton className="surface-chip h-full w-full rounded-lg" />
      </GridCardSection>
      <div className="card-caption">
        <div className="card-caption-label">
          <Skeleton className="surface-chip h-3 w-16" />
          <Skeleton className="surface-chip h-3 w-20" />
        </div>
        <div className="card-caption-body">
          <Skeleton className="surface-chip h-5 w-4/5" />
          <Skeleton className="surface-chip h-4 w-11/12" />
        </div>
        <Skeleton className="surface-chip h-3 w-1/2" />
      </div>
    </GridCard>
  );
}

/** A listing's title plate (GridCardArchiveTitle). */
export function SkeletonArchiveHead() {
  return (
    <GridCard
      className="surface-card-loading archive-head"
      interactive={false}
      variant="content"
    >
      <GridCardSection className="archive-head-stage surface-title-stage surface-plate">
        <Skeleton className="surface-chip h-6 w-2/5" />
      </GridCardSection>
    </GridCard>
  );
}

/** A listing's lead spread (GridCardLead): picture beside its text. */
export function SkeletonLead() {
  return (
    <GridCard className="surface-card-loading" crest={true} slot="lead">
      <GridCardSection className={GRID_LEAD_PANELS.media} flush={true}>
        <Skeleton className="surface-chip h-full w-full rounded-lg" />
      </GridCardSection>
      <GridCardSection
        className={cn("surface-title-stage", GRID_LEAD_PANELS.stage)}
      >
        <div className="flex h-full flex-col gap-4">
          <Skeleton className="surface-chip h-3 w-2/5" />
          <div className="flex flex-1 flex-col justify-center gap-3">
            <Skeleton className="surface-chip h-8 w-11/12" />
            <Skeleton className="surface-chip h-8 w-3/5" />
            <Skeleton className="surface-chip mt-2 h-4 w-full" />
            <Skeleton className="surface-chip h-4 w-4/5" />
          </div>
          <Skeleton className="surface-chip h-4 w-1/2" />
        </div>
      </GridCardSection>
    </GridCard>
  );
}
