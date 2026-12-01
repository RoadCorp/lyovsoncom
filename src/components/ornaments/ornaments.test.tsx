import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ArchiveItems, toArchiveItems } from "@/components/archive-items";
import type { PostSummary } from "@/utilities/post-summary";
import { CLASP_PATH, CLASP_SIZE, MARK_STROKE } from "./geometry";
import { knotPaths } from "./knot-geometry";

/** Every element that draws an ornament (old or new vocabulary). */
const ORNAMENT_RE =
  /class="[^"]*\b(?:ornament-(?:glyph|corner|braid-frieze|winged-eyebrow|lattice|rule)|crest-frame|knot-rule|finis)\b/gu;

const KEYFRAMES_RE = /@keyframes[\s\S]*?\n {2}\}\n/u;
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
    const css = readFileSync(
      resolve(
        import.meta.dirname,
        "../../app/(frontend)/_styles/ornaments.css"
      ),
      "utf8"
    );
    const outsidePulse = css.replace(KEYFRAMES_RE, "");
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
});
