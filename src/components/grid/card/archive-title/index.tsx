import type { ReactNode } from "react";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import type { GridSlot } from "@/components/grid/layout";
import { EternityKnot, Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";

interface GridCardArchiveTitleProps {
  announce?: boolean;
  /**
   * The crest's frame, when the plate is the page's main card (a document
   * page's title, the topics index), not a listing's, whose lead wears it.
   */
  crest?: boolean;
  /** A line under the title: what the archive holds. */
  description?: ReactNode;
  /** The small caps over the title, e.g. "Archive". */
  eyebrow: string;
  /**
   * The count line ("16 posts"). With `announce`, it is a polite live
   * region, so a new search's count is read out.
   */
  /** A page's own placement (a document's title); else beside the nav. */
  slot?: GridSlot;
  status?: ReactNode;
  title: ReactNode;
}

/**
 * A page's title plate: its visible h1 at the head of the grid. Content
 * height on a phone; a 1×1 card from g2, beside the nav, unless a `slot`
 * places it.
 */
export function GridCardArchiveTitle({
  announce = false,
  crest = false,
  description,
  eyebrow,
  slot,
  status,
  title,
}: GridCardArchiveTitleProps) {
  return (
    <GridCard
      className={slot ? undefined : "g2:min-h-(--grid-card-1x1)"}
      crest={crest}
      interactive={false}
      slot={slot}
      variant="content"
    >
      <GridCardSection className="surface-title-stage surface-plate flex flex-col items-center justify-center gap-3 text-center">
        <EternityKnot className="ornament-gilt" />
        <p className="card-eyebrow type-eyebrow">{eyebrow}</p>
        <h1 className="tone-heading type-display text-balance">{title}</h1>
        {description ? (
          <p
            className={cn(
              "tone-muted text-sm",
              slot ? "max-w-[44ch] text-balance" : "max-w-[30ch]"
            )}
          >
            {description}
          </p>
        ) : null}
        {status ? (
          <p
            className="type-eyebrow tone-muted flex items-center gap-2"
            role={announce ? "status" : undefined}
          >
            <Lozenge className="ornament-gilt" size={6} />
            <span>{status}</span>
            <Lozenge className="ornament-gilt" size={6} />
          </p>
        ) : null}
      </GridCardSection>
    </GridCard>
  );
}
