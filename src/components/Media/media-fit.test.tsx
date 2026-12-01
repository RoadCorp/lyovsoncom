import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GridCardActivityFull } from "@/components/grid/card/activity/grid-card-activity-full";
import { GridCardHeroReference } from "@/components/grid/card/hero/reference-hero";
import { Media } from "@/components/Media";
import type { Activity, Media as MediaDoc, Reference } from "@/payload-types";
import { MEDIA_FRAMES } from "./fit";

const COVER = {
  id: 1,
  alt: "The cover",
  url: "/media/cover.jpg",
  filename: "cover.jpg",
  mimeType: "image/jpeg",
  width: 500,
  height: 750,
} as unknown as MediaDoc;

const reference = {
  id: 5,
  slug: "ted-lasso",
  title: "Ted Lasso",
  type: "tvShow",
  image: COVER,
} as unknown as Reference;

const activity = {
  id: 20,
  slug: "ted-lasso",
  activityType: "watch",
  reference,
  participants: [{ id: 1, name: "Rafa Lyóvson", username: "rafa" }],
  finishedAt: "2026-11-02T00:00:00.000Z",
} as unknown as Activity;

const FRAME = /<div class="[^"]*media-frame[^"]*"[^>]*>/gu;
const MAT = /<img[^>]*class="media-mat"[^>]*>/gu;
const MAIN = /<img[^>]*class="media-image"[^>]*>/u;
const SRCSET = /srcSet="(?<srcset>[^"]+)"/u;

function frames(html: string) {
  return html.match(FRAME) ?? [];
}

describe("one fit rule for every picture", () => {
  it("shows the same portrait cover whole on the card and the hero", () => {
    const card = renderToStaticMarkup(
      <GridCardActivityFull activity={activity} />
    );
    const hero = renderToStaticMarkup(
      <GridCardHeroReference reference={reference} />
    );
    const [cardFrame] = frames(card);
    const [heroFrame] = frames(hero);
    // Neither crops the cover: on the card and on the hero from g2 it sits
    // whole on its mat; on a phone the hero's panel takes the cover's shape.
    expect(cardFrame).toContain('data-fit="mat"');
    expect(heroFrame).toContain('data-fit="fill"');
    expect(heroFrame).toContain('data-fit-g2="mat"');
    expect(heroFrame).toContain('data-shape="base"');
    expect(heroFrame).toContain("--media-frame-ratio:0.6667");
    expect(card.match(MAT)).toHaveLength(1);
    expect(hero.match(MAT)).toHaveLength(1);
  });

  it("builds the mat from the picture's own src and srcset, decoratively", () => {
    const html = renderToStaticMarkup(
      <Media
        className="media-frame"
        frame={MEDIA_FRAMES.caption}
        priority={true}
        resource={COVER}
      />
    );
    const [mat] = html.match(MAT) ?? [];
    const [main = ""] = html.match(MAIN) ?? [];
    // The picture comes first, so its request starts at its own priority
    // and the mat shares it.
    expect(html.indexOf(main)).toBeLessThan(html.indexOf(mat ?? ""));
    expect(mat).toContain('alt=""');
    expect(mat).toContain('aria-hidden="true"');
    // Never fetched ahead of the picture itself.
    expect(mat).not.toContain('fetchpriority="high"');
    const matSrcset = mat?.match(SRCSET)?.groups?.srcset;
    expect(matSrcset).toBeTruthy();
    expect(matSrcset).toBe(main.match(SRCSET)?.groups?.srcset);
    expect(main).toContain('fetchPriority="high"');
  });

  it("fills a frame of the picture's shape, with no mat", () => {
    const html = renderToStaticMarkup(
      <Media
        className="media-frame"
        frame={MEDIA_FRAMES.caption}
        resource={{ ...COVER, height: 1000, width: 1500 }}
      />
    );
    expect(frames(html)[0]).toContain('data-fit="fill"');
    expect(html).not.toContain("media-mat");
  });

  it("sets a logo whole on the logo mat, unblurred", () => {
    const html = renderToStaticMarkup(
      <Media className="media-frame" frame={1} logo={true} resource={COVER} />
    );
    expect(frames(html)[0]).toContain('data-ground="logo"');
    expect(html).not.toContain("media-mat");
  });
});
