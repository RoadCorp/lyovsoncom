import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { AppLink } from "@/components/app-link";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import type { GridSlot } from "@/components/grid/layout";
import { EternityKnot, Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import { transitionTypes } from "@/utilities/routes";

interface GridCardArchiveTitleProps {
  announce?: boolean;
  /** Where the archive sits, as a link back (a topic's to the index). */
  back?: { href: string; label: string };
  children?: ReactNode;
  className?: string;
  /**
   * The crest's frame, when the plate is the page's main card (a document
   * page's title), not a listing's, whose lead wears it.
   */
  crest?: boolean;
  /** A line under the title: what the archive holds. */
  description?: ReactNode;
  /** The small caps over the title, e.g. "Archive". */
  eyebrow: string;
  /** When set, the eyebrow links back (e.g. a bio plate's name to the profile). */
  eyebrowHref?: string;
  /** Optional ID on the heading so interactive pages (e.g. search) can focus it. */
  headingId?: string;
  /** A page's own placement (a document's title); else beside the nav. */
  slot?: GridSlot;
  /**
   * The count line ("16 posts"). With `announce`, it is a polite live
   * region, so a new search's count is read out.
   */
  status?: ReactNode;
  title: ReactNode;
}

/**
 * A page's title plate: its visible h1 at the head of the grid. Content
 * height on a phone; a 1×1 card from g2, beside the nav, unless a `slot`
 * places it. A listing's plate is its archive head (`archive-head`): from
 * g3, where the lead spread sits beside the nav, it is set as a one-line
 * rubric across the top of the lead's frame (grid.css), so the archive is
 * named before its first entry at every width.
 */
export function GridCardArchiveTitle({
  announce = false,
  back,
  children,
  className,
  crest = false,
  description,
  eyebrow,
  eyebrowHref,
  headingId,
  slot,
  status,
  title,
}: GridCardArchiveTitleProps) {
  return (
    <GridCard
      className={cn(slot ? undefined : "archive-head", className)}
      crest={crest}
      interactive={false}
      slot={slot}
      variant="content"
    >
      <GridCardSection className="archive-head-stage surface-title-stage surface-plate">
        {back ? (
          <>
            <AppLink
              className="archive-head-back content-link type-eyebrow inline-flex items-center gap-1.5"
              href={back.href}
              transitionTypes={[transitionTypes.navBack]}
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
              {back.label}
            </AppLink>
            <Lozenge className="archive-head-sep ornament-gilt" size={6} />
          </>
        ) : null}
        <EternityKnot className="archive-head-knot ornament-gilt" />
        <p className="archive-head-eyebrow card-eyebrow type-eyebrow">
          {eyebrowHref ? (
            <AppLink
              className="archive-head-back content-link inline-flex items-center"
              href={eyebrowHref}
            >
              {eyebrow}
            </AppLink>
          ) : (
            eyebrow
          )}
        </p>
        <h1
          className="archive-head-title tone-heading type-display"
          id={headingId}
          tabIndex={headingId ? -1 : undefined}
        >
          {title}
        </h1>
        {description ? (
          <p
            className={cn(
              "archive-head-description tone-muted text-base",
              slot ? "max-w-[44ch] text-balance" : "max-w-[30ch]"
            )}
          >
            {description}
          </p>
        ) : null}
        {children}
        {status ? (
          <p
            className="archive-head-status type-eyebrow tone-muted"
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
