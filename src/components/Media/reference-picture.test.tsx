import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Reference } from "@/payload-types";
import { MEDIA_FRAMES } from "./fit";
import { hasReferencePicture, ReferencePicture } from "./reference-picture";

const crest = (id: number) => ({
  id,
  alt: "",
  height: 400,
  url: `/crest-${id}.png`,
  width: 400,
});

const match = {
  id: 1,
  slug: "arsenal-vs-manchester-united",
  title: "Arsenal vs Manchester United",
  type: "match",
  status: "final",
  home: { id: 2, title: "Arsenal", image: crest(2) },
  away: { id: 3, title: "Manchester United", image: crest(3) },
  scoreAway: 2,
  scoreHome: 3,
  image: null,
} as unknown as Reference;

const draw = (reference: Reference) =>
  renderToStaticMarkup(
    <ReferencePicture
      frame={MEDIA_FRAMES.caption}
      reference={reference}
      size="400px"
    />
  );

describe("a match's picture", () => {
  it("is its crests and score, named once for a screen reader", () => {
    expect(hasReferencePicture(match)).toBe(true);
    const html = draw(match);
    expect(html).toContain(
      'aria-label="Arsenal 3, Manchester United 2, final"'
    );
    expect(html.match(/match-plate-crest/gu)).toHaveLength(2);
  });

  it("keeps the score back until full time", () => {
    const html = draw({ ...match, status: "live" });
    expect(html).toContain('aria-label="Arsenal v Manchester United"');
    expect(html).not.toContain(">3<");
  });

  it("says what decided a drawn cup tie", () => {
    const tie = { ...match, scoreAway: 3, scoreNote: " 4–3 pens " };
    expect(draw(tie as Reference)).toContain(
      '<p class="match-plate-note">4–3 pens</p>'
    );
    expect(draw(match)).not.toContain("match-plate-note");
  });

  it("falls back to the poster without both crests", () => {
    const poster = {
      ...match,
      away: 3,
      image: crest(9),
    } as unknown as Reference;
    const html = draw(poster);
    expect(html).not.toContain("match-plate");
    expect(html).toContain("crest-9.png");
    expect(hasReferencePicture({ ...poster, image: null })).toBe(false);
  });
});
