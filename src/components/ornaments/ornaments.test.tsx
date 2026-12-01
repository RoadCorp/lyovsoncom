import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ArchiveItems, toArchiveItems } from "@/components/archive-items";
import type { PostSummary } from "@/utilities/post-summary";
import { CrestFrame } from "./crest-frame";
import { CLASP_PATH, CLASP_SIZE, MARK_STROKE } from "./geometry";
import {
  BAND_WIDTH,
  KNOT_BITE_RADIUS,
  KNOT_CORNER_RADIUS,
  KNOT_SIZE,
  knotPaths,
  TURN_SIZE,
  turnPaths,
} from "./knot-geometry";

/** Every element that draws an ornament (old or new vocabulary). */
const ORNAMENT_RE =
  /class="[^"]*\b(?:ornament-(?:glyph|corner|braid-frieze|winged-eyebrow|lattice|rule)|crest-frame|knot-rule|finis)\b/gu;

const KEYFRAMES_RE = /@keyframes[\s\S]*?\n {2}\}\n/u;
const POINT_RE = /(?<x>-?[\d.]+) (?<y>-?[\d.]+)/gu;
const CREST_CORNER_RE = /--crest-corner:\s*(?<size>\d+)px/u;
const TURN_CLASS_RE = /class="crest-turn(?: crest-turn--end)?"/gu;
const CREST_TURN_RE = /--crest-turn:\s*(?<size>\d+)px/u;
const CREST_PADDING_RE =
  /\.grid-card--crest \{[^}]*padding:\s*calc\(var\(--crest-corner\)/u;

const ornamentsCss = readFileSync(
  resolve(import.meta.dirname, "../../app/(frontend)/_styles/ornaments.css"),
  "utf8"
);
const OPACITY_RE = /opacity\s*:/u;

function posts(count: number): PostSummary[] {
  return Array.from(
    { length: count },
    (_, index) =>
      ({
        id: index + 1,
        slug: `post-${index + 1}`,
        title: `Post ${index + 1}`,
        type: "article",
        publishedAt: "2026-11-01T00:00:00.000Z",
        populatedAuthors: [],
        topics: [],
      }) as unknown as PostSummary
  );
}

describe("ornaments", () => {
  it("puts the crest on the lead card only and leaves the other cards plain", () => {
    const html = renderToStaticMarkup(
      <ArchiveItems items={toArchiveItems(posts(25), "post")} lead={true} />
    );
    const ornaments = html.match(ORNAMENT_RE) ?? [];
    // One crest frame on the lead card; the 24 others carry no marks.
    expect(ornaments).toHaveLength(1);
    expect(html.match(/class="crest-frame"/gu)).toHaveLength(1);
  });

  it("leaves no opacity tiers on ornaments", () => {
    const outsidePulse = ornamentsCss.replace(KEYFRAMES_RE, "");
    expect(outsidePulse).not.toMatch(OPACITY_RE);
  });

  it("weaves the corner knot over and under at all nine crossings", () => {
    const knot = knotPaths();
    expect(knot.crossings).toBe(9);
    // One short over-run per crossing.
    expect(knot.over.match(/M/gu)).toHaveLength(9);
  });

  it("draws the eternity clasp as a frame and a hash of eight strand runs", () => {
    // Outer square, inner square, and each of the four strands broken once
    // where it passes under.
    expect(CLASP_PATH.match(/M/gu)).toHaveLength(10);
    expect(CLASP_SIZE).toBeCloseTo((4 * MARK_STROKE + 12) * Math.SQRT2, 1);
  });

  it("sets the corner knot into its block with at least a mark stroke of ink round every cut", () => {
    const points = [...knotPaths().strands.matchAll(POINT_RE)].map(
      (match) => [Number(match.groups?.x), Number(match.groups?.y)] as const
    );
    expect(points.length).toBeGreaterThan(100);
    // Distance from each point on a cut's centre line to the block's
    // nearest edge: the sides, the card's rounded corner, the field's bite.
    const edges = points.flatMap(([x, y]) => [
      Math.min(x, y),
      KNOT_SIZE - Math.max(x, y),
      Math.hypot(KNOT_SIZE - x, KNOT_SIZE - y) - KNOT_BITE_RADIUS,
      x < KNOT_CORNER_RADIUS && y < KNOT_CORNER_RADIUS
        ? KNOT_CORNER_RADIUS -
          Math.hypot(KNOT_CORNER_RADIUS - x, KNOT_CORNER_RADIUS - y)
        : Number.POSITIVE_INFINITY,
    ]);
    // Ink left between the cut's edge and the block's edge.
    expect(Math.min(...edges) - MARK_STROKE / 2).toBeGreaterThanOrEqual(
      MARK_STROKE
    );
  });

  it("clears the corner blocks with the lead card's content inset", () => {
    // The card's padding starts below the corner block the SVG draws.
    expect(ornamentsCss.match(CREST_CORNER_RE)?.groups?.size).toBe(
      String(KNOT_SIZE)
    );
    expect(ornamentsCss).toMatch(CREST_PADDING_RE);
  });

  it("carries the braid round the bottom corners, as the band's own cut", () => {
    const html = renderToStaticMarkup(<CrestFrame />);
    // Two braided turns, each a masked quarter ring, and no plain elbows.
    expect(html.match(TURN_CLASS_RE)).toHaveLength(2);
    expect(ornamentsCss).not.toContain("border-bottom-left-radius");
    expect(ornamentsCss.match(CREST_TURN_RE)?.groups?.size).toBe(
      String(TURN_SIZE)
    );
    const turn = turnPaths();
    // A crossing where each run meets the turn and one between.
    expect(turn.crossings).toBe(3);
    expect(turn.over.match(/M/gu)).toHaveLength(3);
    // Every cut stays inside the quarter ring with a mark stroke of ink
    // either side, as in the straight runs.
    const radii = [...turn.strands.matchAll(POINT_RE)]
      .map((match) => [Number(match.groups?.x), Number(match.groups?.y)])
      .filter(([x, y]) => x <= TURN_SIZE && y >= 0)
      .map(([x, y]) => Math.hypot(TURN_SIZE - x, y));
    const inner = TURN_SIZE - BAND_WIDTH;
    expect(Math.min(...radii) - MARK_STROKE / 2 - inner).toBeGreaterThanOrEqual(
      MARK_STROKE
    );
    expect(
      TURN_SIZE - Math.max(...radii) - MARK_STROKE / 2
    ).toBeGreaterThanOrEqual(MARK_STROKE);
  });
});
