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
/* The over-run at a band tile's crossing, from the CSS mask's data URL. */
const HORIZONTAL_TILE_OVER_RE =
  /width='18' height='10'.*?d='M(?<x0>-?[\d.]+) (?<y0>-?[\d.]+)L(?<x1>-?[\d.]+) (?<y1>-?[\d.]+)M/u;
const VERTICAL_TILE_OVER_RE =
  /width='10' height='18'.*?d='M(?<x0>-?[\d.]+) (?<y0>-?[\d.]+)L(?<x1>-?[\d.]+) (?<y1>-?[\d.]+)M/u;
const COMMENT_RE = /\/\*[\s\S]*?\*\//gu;
const RULE_RE = /(?<selectors>[^{}]+)\{(?<body>[^{}]*)\}/gu;
const SCALE_X_RE = /transform:\s*scaleX\(-1\)/u;
const SCALE_Y_RE = /transform:\s*scaleY\(-1\)/u;

/** Mirrors a band run's own rules apply to it (and so to its mask). */
function flipsOf(selector: string) {
  let x = 1;
  let y = 1;
  for (const match of ornamentsCss.replace(COMMENT_RE, "").matchAll(RULE_RE)) {
    const selectors = (match.groups?.selectors ?? "")
      .split(",")
      .map((part) => part.trim());
    if (!selectors.includes(selector)) {
      continue;
    }
    const body = match.groups?.body ?? "";
    if (SCALE_X_RE.test(body)) {
      x = -1;
    }
    if (SCALE_Y_RE.test(body)) {
      y = -1;
    }
  }
  return { x, y };
}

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
    // One crest frame, on the lead spread; the 24 cards after it carry no
    // marks.
    expect(html.match(/class="crest-frame"/gu)).toHaveLength(1);
    const [lead, ...rest] = html.split("</article>");
    expect(lead).toContain("crest-frame");
    expect(rest.join("").match(ORNAMENT_RE) ?? []).toHaveLength(0);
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

  it("keeps the braid alternating through both bottom turns", () => {
    // +1 when the strand passing over at a crossing goes from the band's
    // outer edge to its inner edge, travelling from a side run through the
    // turn into the bottom run (down the left side and rightwards, or down
    // the right side and leftwards). A constant sign alternates over and
    // under along each strand; where a run meets the turn on a shared
    // crossing, a different sign cuts a V-notch.
    const tileRun = (selector: string) => {
      const vertical = selector.includes("sides");
      const tile = ornamentsCss.match(
        vertical ? VERTICAL_TILE_OVER_RE : HORIZONTAL_TILE_OVER_RE
      )?.groups;
      expect(tile, selector).toBeDefined();
      const [x0, y0, x1, y1] = [tile?.x0, tile?.y0, tile?.x1, tile?.y1].map(
        Number
      );
      const flip = flipsOf(selector);
      return { dx: (x1 - x0) * flip.x, dy: (y1 - y0) * flip.y };
    };
    const runSign = (
      selector: string,
      travel: readonly [number, number],
      outward: readonly [number, number]
    ) => {
      const { dx, dy } = tileRun(selector);
      const along = dx * travel[0] + dy * travel[1];
      const out = dx * outward[0] + dy * outward[1];
      return -Math.sign(along * out);
    };
    // The turn is drawn bottom-left, from its side run (along 0) to its
    // bottom run (along 1); the bottom-right is its mirror, so it carries
    // the same sign travelling down its side and leftwards.
    const turnSigns = turnPaths()
      .over.split("M")
      .filter(Boolean)
      .map((run) => {
        const points = [...run.matchAll(POINT_RE)].map((match) =>
          Math.hypot(
            TURN_SIZE - Number(match.groups?.x),
            Number(match.groups?.y)
          )
        );
        // Radius falls from the outer edge to the inner: +1.
        return Math.sign((points[0] ?? 0) - (points.at(-1) ?? 0));
      });
    expect(turnSigns).toHaveLength(3);
    expect(new Set(turnSigns).size, "the turn alternates").toBe(1);
    const [atSide, , atBottom] = turnSigns;

    const joins = {
      "bottom-left, side": runSign(
        ".crest-band--sides::before",
        [0, 1],
        [-1, 0]
      ),
      "bottom-left, bottom": runSign(
        ".crest-band--bottom::before",
        [1, 0],
        [0, 1]
      ),
      "bottom-right, side": runSign(
        ".crest-band--sides::after",
        [0, 1],
        [1, 0]
      ),
      "bottom-right, bottom": runSign(
        ".crest-band--bottom::after",
        [-1, 0],
        [0, 1]
      ),
    };
    for (const [join, sign] of Object.entries(joins)) {
      expect.soft(sign, join).toBe(join.endsWith("side") ? atSide : atBottom);
    }
  });
});
