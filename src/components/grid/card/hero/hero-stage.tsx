import type { ReactNode } from "react";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_HERO_PANELS } from "@/components/grid/layout";
import { cn } from "@/lib/utils";

export const LONG_HERO_TITLE = 50;
const VERY_LONG_HERO_TITLE = 80;

/**
 * The hero title panel has a fixed height, so long titles step down a size
 * instead of overflowing it (they are page headings, so they aren't clamped).
 */
export function heroTitleSize(title: string | null | undefined) {
  const length = title?.length ?? 0;
  if (length > VERY_LONG_HERO_TITLE) {
    return "text-lg";
  }
  if (length > LONG_HERO_TITLE) {
    return "text-xl";
  }
  return "type-display";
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
