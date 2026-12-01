import type { CSSProperties, ReactNode } from "react";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_HERO_PANELS } from "@/components/grid/layout";
import { cn } from "@/lib/utils";

/**
 * The hero title's size eases down continuously as the title lengthens and
 * as its stage narrows (`.type-hero-title`, globals.css); the title's length
 * is its one input from here.
 */
export function heroTitleProps(title: string | null | undefined): {
  className: string;
  style: CSSProperties;
} {
  return {
    className: "type-hero-title",
    style: {
      "--hero-title-chars": Math.max(title?.length ?? 0, 1),
    } as CSSProperties,
  };
}

interface HeroStageProps {
  children: ReactNode;
  className?: string;
}

/** Shared right/bottom title-stage panel for 2×1 / 1×2 hero cards. */
export function HeroStage({ children, className }: HeroStageProps) {
  return (
    <GridCardSection
      className={cn("surface-title-stage", GRID_HERO_PANELS.stage, className)}
    >
      {children}
    </GridCardSection>
  );
}
