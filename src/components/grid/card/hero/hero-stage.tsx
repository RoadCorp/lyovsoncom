import type { CSSProperties, ReactNode } from "react";
import { Children, isValidElement } from "react";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_HERO_PANELS } from "@/components/grid/layout";
import { Lozenge } from "@/components/ornaments";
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

/**
 * Shared right/bottom title-stage panel for 2×1 / 1×2 hero cards. The
 * section's own inset is the stage's one padding; its content adds none.
 */
export function HeroStage({ children, className }: HeroStageProps) {
  return (
    <GridCardSection
      className={cn("surface-title-stage", GRID_HERO_PANELS.stage, className)}
    >
      {children}
    </GridCardSection>
  );
}

/**
 * The hero's eyebrow: small caps parted by lozenges. Each item leads with
 * its lozenge and the run hangs that lozenge past a clipped edge
 * (`.eyebrow-list`), so a wrapped line starts on a word, never a lozenge.
 */
export function HeroEyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="type-eyebrow eyebrow-list">
      <span className="eyebrow-list-items">
        {Children.toArray(children).map((item, index) => (
          <span
            className="eyebrow-list-item"
            key={isValidElement(item) ? item.key : index}
          >
            <Lozenge className="ornament-gilt" size={6} />
            {item}
          </span>
        ))}
      </span>
    </p>
  );
}
