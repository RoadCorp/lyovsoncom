import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  CLASP_PATH,
  CLASP_SIZE,
  JEWEL_PATH,
  JEWEL_SIZE,
  MARK_STROKE,
} from "./geometry";

/* Woodcut marks drawn from the crest. Every mark is decorative and hidden
   from assistive technology; colour comes from `currentColor`, set by the
   .ornament-ink (marks) and .ornament-gilt (illumination) classes. */

interface MarkProps {
  className?: string;
}

/** Tier 4: a solid diamond, for separators and list points. */
export function Lozenge({
  className,
  size = 7,
}: MarkProps & { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("ornament-glyph", className)}
      focusable="false"
      height={size}
      viewBox="0 0 8 8"
      width={size}
    >
      <path d="M4 0L8 4L4 8L0 4Z" fill="currentColor" />
    </svg>
  );
}

/** The crest's eternity clasp: a woven hash in a diamond frame. */
export function EternityKnot({ className }: MarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={cn("ornament-glyph", className)}
      focusable="false"
      height={CLASP_SIZE}
      viewBox={`0 0 ${CLASP_SIZE} ${CLASP_SIZE}`}
      width={CLASP_SIZE}
    >
      <path d={CLASP_PATH} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

/**
 * Tier 3: an essay's section break. Two ink rules run into a gilt clasp,
 * as the crest's top edge runs into its clasp. Built from spans: the CMS
 * can nest a rule inside a paragraph, where an <hr> or <div> is invalid
 * and breaks hydration.
 */
export function KnotRule({ className }: MarkProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: <hr> is not valid inside the paragraphs this can sit in.
    <span
      aria-orientation="horizontal"
      className={cn("knot-rule", className)}
      role="separator"
    >
      <span aria-hidden="true" className="knot-rule-line" />
      <EternityKnot className="ornament-gilt" />
      <span aria-hidden="true" className="knot-rule-line" />
    </span>
  );
}

const FINIS_WIDTH = 72;
const FINIS_HEIGHT = 24;

/**
 * Tier 3: the end of an essay. The crest's foot: two ink bars meeting at a
 * gilt jewel.
 */
export function Finis({ className }: MarkProps) {
  const centre = FINIS_WIDTH / 2;
  const jewelTop = FINIS_HEIGHT - JEWEL_SIZE;
  // The bars stop short of the jewel by a mark-stroke gap, along their slope.
  const reach = JEWEL_SIZE / 2 + MARK_STROKE * 1.5;
  const midY = jewelTop + JEWEL_SIZE / 2;
  return (
    <svg
      aria-hidden="true"
      className={cn("finis", className)}
      focusable="false"
      height={FINIS_HEIGHT}
      viewBox={`0 0 ${FINIS_WIDTH} ${FINIS_HEIGHT}`}
      width={FINIS_WIDTH}
    >
      <path
        className="ornament-ink"
        d={`M2 ${MARK_STROKE}L${centre - reach} ${midY}M${FINIS_WIDTH - 2} ${MARK_STROKE}L${centre + reach} ${midY}`}
        fill="none"
        stroke="currentColor"
        strokeLinecap="square"
        strokeWidth={MARK_STROKE}
      />
      <g
        className="ornament-gilt"
        transform={`translate(${centre - JEWEL_SIZE / 2} ${jewelTop})`}
      >
        <path d={JEWEL_PATH} fill="currentColor" fillRule="evenodd" />
      </g>
    </svg>
  );
}

/**
 * Activity-type seal: the type's icon in a tinted ring, with its label.
 */
export function ActivitySeal({
  activityType,
  icon,
  label,
  sublabel,
}: {
  activityType?: string | null;
  icon: ReactNode;
  label: string;
  sublabel?: string | null;
}) {
  return (
    <div
      className="activity-seal-content flex flex-col items-center justify-center gap-1.5 text-center"
      data-activity-type={activityType ?? undefined}
    >
      <span aria-hidden="true" className="activity-seal-ring">
        {icon}
      </span>
      <span className="activity-seal-label type-eyebrow leading-none font-bold">
        {label}
      </span>
      {sublabel ? (
        <span className="tone-muted text-label leading-none">{sublabel}</span>
      ) : null}
    </div>
  );
}
