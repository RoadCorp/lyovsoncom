import type { ReactNode } from "react";
import { AppLink } from "@/components/app-link";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import type { GridSlot } from "@/components/grid/layout";
import { EternityKnot } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import { homeRoute } from "@/utilities/routes";

interface GridCardEmptyStateProps {
  children?: ReactNode;
  className?: string;
  /**
   * When the empty state is the page's main card (404, offline, error, a
   * placeholder page), it wears the crest frame; otherwise the clasp marks
   * it.
   */
  crest?: boolean;
  description: ReactNode;
  /** Set the title at display size (the 404 numeral). */
  display?: boolean;
  eyebrow?: string;
  slot?: GridSlot;
  title: string;
  titleAs?: "h1" | "h2";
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
  slot,
  title,
  titleAs: Title = "h2",
  variant = "default",
}: GridCardEmptyStateProps) {
  return (
    <GridCard
      className={cn(className)}
      crest={crest}
      interactive={false}
      slot={slot}
      variant={variant}
    >
      <GridCardSection className="col-span-full row-span-full flex flex-col items-center justify-center gap-3 px-6 text-center">
        {crest ? null : <EternityKnot className="ornament-gilt" />}
        {eyebrow ? (
          <p className="card-eyebrow type-eyebrow">{eyebrow}</p>
        ) : null}
        <Title
          className={cn("tone-heading", display ? "type-display" : "text-xl")}
        >
          {title}
        </Title>
        <div className="tone-muted space-y-2 text-sm leading-relaxed">
          {description}
        </div>
        {children}
      </GridCardSection>
    </GridCard>
  );
}

/** The 404 page's card. */
export function GridCardNotFound() {
  return (
    <GridCardEmptyState
      crest={true}
      description={<p>This page could not be found.</p>}
      display={true}
      title="404"
      titleAs="h1"
    >
      <AppLink
        className="ui-focus-ring rounded-sm text-sm text-(--accent-link) underline underline-offset-4"
        href={homeRoute()}
      >
        Go to the homepage
      </AppLink>
    </GridCardEmptyState>
  );
}
