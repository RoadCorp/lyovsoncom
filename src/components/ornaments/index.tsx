import type { ReactNode } from "react";
import { useId } from "react";
import { cn } from "@/lib/utils";
import {
  CLASP_PATH,
  CLASP_SIZE,
  FINIS,
  JEWEL_PATH,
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

/**
 * Tier 3: the end of an essay. The crest's foot: the shield's bottom point
 * as a solid ink wedge, its frame band cut from the field, ending in the
 * gilt jewel, as the lead card's frame ends in the jewel.
 */
export function Finis({ className }: MarkProps) {
  const mask = useId();
  return (
    <svg
      aria-hidden="true"
      className={cn("finis", className)}
      focusable="false"
      height={FINIS.height}
      viewBox={`0 0 ${FINIS.width} ${FINIS.height}`}
      width={FINIS.width}
    >
      <mask
        height={FINIS.height}
        id={mask}
        maskUnits="userSpaceOnUse"
        width={FINIS.width}
        x="0"
        y="0"
      >
        <rect fill="#fff" height={FINIS.height} width={FINIS.width} />
        <path d={FINIS.notch} fill="#000" />
        <path
          d={FINIS.cuts}
          fill="none"
          stroke="#000"
          strokeWidth={MARK_STROKE}
        />
      </mask>
      <path
        className="ornament-ink"
        d={FINIS.wedge}
        fill="currentColor"
        mask={`url(#${mask})`}
      />
      <g
        className="ornament-gilt"
        transform={`translate(${FINIS.jewel[0]} ${FINIS.jewel[1]})`}
      >
        <path d={JEWEL_PATH} fill="currentColor" fillRule="evenodd" />
      </g>
    </svg>
  );
}

/**
 * The house monogram: the crest's L cut from an ink block (gold leaf by
 * night) and framed by a gilt rule and diamonds, as an essay's woodcut
 * initial (prose.css). For a hero that sits beside the nav's crest, so the
 * crest isn't shown twice. Decorative: the page's title names the site.
 */
export function MonogramPlate({ className }: MarkProps) {
  return (
    <span aria-hidden="true" className={cn("woodcut-initial", className)}>
      L
    </span>
  );
}

/**
 * Activity-type seal: the type's icon in a tinted ring, with its label.
 */
export function ActivitySeal({
  activityType,
  count,
  icon,
  label,
  sublabel,
}: {
  activityType?: string | null;
  count?: number;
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
      {count === undefined ? null : (
        <span className="tone-heading g2:text-2xl font-serif text-lg leading-none font-semibold">
          {count}
        </span>
      )}
      <span className="activity-seal-label type-eyebrow leading-none font-semibold">
        {label}
      </span>
      {sublabel ? (
        <span className="tone-muted text-label leading-none">{sublabel}</span>
      ) : null}
    </div>
  );
}
