import { ChevronDown } from "lucide-react";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import type { LexicalHeading } from "@/utilities/extract-lexical-headings";
import { TableOfContentsList } from "./table-of-contents-list";

export interface GridCardTableOfContentsProps {
  className?: string;
  headings: LexicalHeading[];
}

/** The rail's Contents card, from g2; phones get the disclosure below. */
export const GridCardTableOfContents = ({
  className,
  headings,
}: GridCardTableOfContentsProps) => {
  if (headings.length === 0) {
    return null;
  }

  return (
    <GridCard
      aria-label="Table of contents"
      as="nav"
      className={cn(
        "g2:min-h-(--grid-card-1x1) g2:w-(--grid-card-1x1) g3:min-h-0",
        className
      )}
      frameLabel="Contents"
      variant="content"
    >
      <GridCardSection className="surface-rail-panel relative">
        <TableOfContentsList headings={headings} />
      </GridCardSection>
    </GridCard>
  );
};

/**
 * Contents on a phone: a closed disclosure at the head of the essay, so the
 * text starts on the first screen. Hidden from g2, where the rail card is.
 */
export const TableOfContentsDisclosure = ({
  headings,
}: {
  headings: LexicalHeading[];
}) => {
  if (headings.length === 0) {
    return null;
  }

  return (
    <details className="toc-disclosure g2:hidden">
      <summary className="toc-disclosure-summary">
        <Lozenge className="ornament-gilt" size={6} />
        <span className="type-eyebrow">Contents</span>
        <ChevronDown
          aria-hidden="true"
          className="toc-disclosure-chevron h-4 w-4"
        />
      </summary>
      <nav aria-label="Table of contents" className="toc-disclosure-body">
        <TableOfContentsList closeParentDisclosure={true} headings={headings} />
      </nav>
    </details>
  );
};
