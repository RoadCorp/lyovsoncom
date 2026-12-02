import type { ReactNode } from "react";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import type { GridSlot } from "@/components/grid/layout";
import { LinkLine } from "@/components/link-line";
import { EternityKnot } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import {
  activitiesRoute,
  homeRoute,
  postsRoute,
  topicsRoute,
} from "@/utilities/routes";

interface GridCardEmptyStateProps {
  children?: ReactNode;
  className?: string;
  /**
   * When the empty state is the page's main card (404, offline, error, a
   * placeholder page), it is the page's title plate: the burgundy plate in
   * the crest's frame, beside the nav and as tall as it from g2. Otherwise
   * it is a plain card the knot marks.
   */
  crest?: boolean;
  description: ReactNode;
  /** Set the title at display size (the 404 numeral). */
  display?: boolean;
  eyebrow?: string;
  headingId?: string;
  slot?: GridSlot;
  title: string;
  titleAs?: "h1" | "h2";
  /** A voice for the title (a person's, on their own page). */
  titleClassName?: string;
  /** "content" lets the card grow with longer text instead of staying square. */
  variant?: "default" | "content";
}

/** The one empty state: nothing here, why, and where to go instead. */
export function GridCardEmptyState({
  children,
  className,
  crest = false,
  description,
  display = false,
  eyebrow,
  headingId,
  slot,
  title,
  titleAs: Title = "h2",
  titleClassName,
  variant = "default",
}: GridCardEmptyStateProps) {
  return (
    <GridCard
      className={cn(crest && "g2:min-h-(--grid-card-1x1)", className)}
      crest={crest}
      interactive={false}
      slot={slot}
      variant={variant}
    >
      <GridCardSection
        className={cn(
          "col-span-full row-span-full flex flex-col items-center justify-center gap-3 text-center",
          crest && "surface-title-stage surface-plate px-6 py-8"
        )}
      >
        <EternityKnot className="ornament-gilt" />
        {eyebrow ? (
          <p className="card-eyebrow type-eyebrow">{eyebrow}</p>
        ) : null}
        <Title
          className={cn(
            "tone-heading",
            display ? "type-monument" : "text-xl",
            titleClassName
          )}
          id={headingId}
          tabIndex={headingId ? -1 : undefined}
        >
          {title}
        </Title>
        <div className="tone-muted max-w-[46ch] space-y-2 text-sm leading-relaxed text-pretty">
          {description}
        </div>
        {children}
      </GridCardSection>
    </GridCard>
  );
}

/** The 404 page's card: where to go instead, as a line of links. */
export function GridCardNotFound() {
  return (
    <GridCardEmptyState
      crest={true}
      description={
        <p>
          This page could not be found. It may have moved, or the address may be
          mistyped.
        </p>
      }
      display={true}
      eyebrow="Not found"
      slot="wideTop"
      title="404"
      titleAs="h1"
      variant="content"
    >
      <div className="hero-footer mt-2 w-full max-w-md pt-4">
        <LinkLine
          label="Elsewhere in the archive"
          links={[
            { href: homeRoute(), text: "Home" },
            { href: postsRoute(), text: "Posts" },
            { href: activitiesRoute(), text: "Activities" },
            { href: topicsRoute(), text: "Topics" },
          ]}
        />
      </div>
    </GridCardEmptyState>
  );
}
