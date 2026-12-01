import type { CSSProperties, ReactNode } from "react";
import { GridCard } from "@/components/grid/card";
import { ClampWords } from "@/components/grid/card/caption";
import {
  HeroEyebrow,
  heroTitleProps,
} from "@/components/grid/card/hero/hero-stage";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_LEAD_PANELS } from "@/components/grid/layout";
import { cn } from "@/lib/utils";

/**
 * The lead title's classes and size: display type eased by its length and
 * its stage's width, as a hero's, and never clamped.
 */
export function leadTitleProps(title: string | null | undefined): {
  className: string;
  style: CSSProperties;
} {
  const { className, style } = heroTitleProps(title);
  return {
    className: cn("ui-drawn-title tone-heading text-balance", className),
    style,
  };
}

interface GridCardLeadProps {
  className?: string;
  /** The standfirst under the title. */
  dek?: ReactNode;
  /** The eyebrow's items, parted by lozenges. */
  eyebrow: ReactNode[];
  /** Byline, topics or stack, at the foot of the text. */
  footer?: ReactNode;
  /**
   * The picture panel's content. Without one the text takes the whole
   * spread, set centred.
   */
  media?: ReactNode;
  /** The h2 (in its link and transition), sized with `leadTitleProps`. */
  title: ReactNode;
}

/**
 * A listing's lead: its first item as a magazine opening in the crest frame.
 * From g2 a two-unit spread, the picture on the left and the eyebrow, title,
 * standfirst and byline on the right; on a phone a tall card, the picture
 * over the text. Placement is the `lead` grid slot.
 */
export function GridCardLead({
  className,
  dek,
  eyebrow,
  footer,
  media,
  title,
}: GridCardLeadProps) {
  const typeset = !media;

  return (
    <GridCard as="article" className={className} crest={true} slot="lead">
      {media ? (
        <GridCardSection className={GRID_LEAD_PANELS.media} flush={true}>
          {media}
        </GridCardSection>
      ) : null}
      <GridCardSection
        className={cn("surface-title-stage", GRID_LEAD_PANELS.stage)}
      >
        <div
          className={cn(
            "flex h-full flex-col gap-4",
            typeset && "lead-typeset items-center text-center"
          )}
        >
          <HeroEyebrow>{eyebrow}</HeroEyebrow>
          <div
            className={cn(
              "flex flex-1 flex-col justify-center gap-3",
              typeset && "items-center"
            )}
          >
            {title}
            {dek ? (
              <p
                className={cn(
                  "lead-dek tone-muted text-base",
                  typeset && "max-w-[46ch]"
                )}
              >
                {/* Whole words, so the clamp never ends inside one. */}
                {typeof dek === "string" ? <ClampWords text={dek} /> : dek}
              </p>
            ) : null}
          </div>
          {footer}
        </div>
      </GridCardSection>
    </GridCard>
  );
}
