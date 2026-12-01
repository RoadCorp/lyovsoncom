import type { ReactNode } from "react";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { EternityKnot, Lozenge } from "@/components/ornaments";

interface GridCardArchiveTitleProps {
  announce?: boolean;
  /** A line under the title: what the archive holds. */
  description?: ReactNode;
  /** The small caps over the title, e.g. "Archive". */
  eyebrow: string;
  /**
   * The count line ("16 posts"). With `announce`, it is a polite live
   * region, so a new search's count is read out.
   */
  status?: ReactNode;
  title: ReactNode;
}

/**
 * An archive's title plate: the page's visible h1 at the head of the grid.
 * Content height on a phone; a 1×1 card from g2, beside the nav.
 */
export function GridCardArchiveTitle({
  announce = false,
  description,
  eyebrow,
  status,
  title,
}: GridCardArchiveTitleProps) {
  return (
    <GridCard
      className="g2:min-h-(--grid-card-1x1)"
      interactive={false}
      variant="content"
    >
      <GridCardSection className="surface-title-stage surface-plate flex flex-col items-center justify-center gap-3 text-center">
        <EternityKnot className="ornament-gilt" />
        <p className="card-eyebrow type-eyebrow">{eyebrow}</p>
        <h1 className="tone-heading type-display text-balance">{title}</h1>
        {description ? (
          <p className="tone-muted max-w-[30ch] text-sm">{description}</p>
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
