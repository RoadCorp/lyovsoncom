import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { GridCardActivitiesPreview } from "@/components/grid/card/activity/grid-card-activities-preview";
import { GridCardActivityFull } from "@/components/grid/card/activity/grid-card-activity-full";
import { GridCardActivityLead } from "@/components/grid/card/activity/grid-card-activity-lead";
import { GridCardHeroReference } from "@/components/grid/card/hero/reference-hero";
import { GridCardPostFull } from "@/components/grid/card/post/grid-card-post-full";
import {
  GridCardProject,
  GridCardProjectHero,
} from "@/components/grid/card/project";
import { GridCardRelatedProjects } from "@/components/grid/card/project/details";
import { GridCardReferences } from "@/components/grid/card/references/grid-card-references";
import { Media } from "@/components/Media";
import type { Activity, Media as MediaDoc, Reference } from "@/payload-types";
import type { ProjectCardData } from "@/utilities/get-projects";
import type { PostSummary } from "@/utilities/post-summary";
import { MEDIA_FRAMES } from "./fit";

// Rich text pulls in embeds' stylesheets, which node can't load; these
// cards' media fit doesn't depend on it.
vi.mock("@/components/RichText", () => ({ default: () => null }));

const COVER = {
  id: 1,
  alt: "The cover",
  url: "/media/cover.jpg",
  filename: "cover.jpg",
  mimeType: "image/jpeg",
  width: 500,
  height: 750,
} as unknown as MediaDoc;

const SQUARE = {
  id: 2,
  alt: "Square illustration",
  url: "/media/square.jpg",
  filename: "square.jpg",
  mimeType: "image/jpeg",
  width: 1024,
  height: 1024,
} as unknown as MediaDoc;

const WIDESCREEN = {
  id: 3,
  alt: "Widescreen photo",
  url: "/media/wide.jpg",
  filename: "wide.jpg",
  mimeType: "image/jpeg",
  width: 1600,
  height: 900,
} as unknown as MediaDoc;

const SCREENSHOT = {
  id: 4,
  alt: "Homepage screenshot",
  url: "/media/shot.jpg",
  filename: "shot.jpg",
  mimeType: "image/jpeg",
  width: 2880,
  height: 1800,
} as unknown as MediaDoc;

const reference = {
  id: 5,
  slug: "ted-lasso",
  title: "Ted Lasso",
  type: "tvShow",
  image: COVER,
} as unknown as Reference;

const albumReference = {
  id: 6,
  slug: "in-rainbows",
  title: "In Rainbows",
  type: "music",
  image: SQUARE,
} as unknown as Reference;

const personReference = {
  id: 7,
  slug: "ada",
  title: "Ada Lovelace",
  type: "person",
  image: WIDESCREEN,
} as unknown as Reference;

const activity = {
  id: 20,
  slug: "ted-lasso",
  activityType: "watch",
  reference,
  participants: [{ id: 1, name: "Rafa Lyóvson", username: "rafa" }],
  finishedAt: "2026-11-02T00:00:00.000Z",
} as unknown as Activity;

const post = {
  id: 10,
  slug: "the-vercel-stack",
  title: "The Vercel Stack",
  description: "Building with Next.js and Vercel.",
  type: "article",
  publishedAt: "2026-11-01T00:00:00.000Z",
  featuredImage: SQUARE,
  populatedAuthors: [{ id: 1, name: "Rafa Lyóvson", username: "rafa" }],
  topics: [],
  project: null,
} as unknown as PostSummary;

const project = {
  id: 30,
  slug: "avenews",
  name: "Avenews",
  kind: "portfolio",
  description: "A daily Armenian news digest.",
  client: "Avenews",
  stack: ["Next.js"],
  url: "https://www.avenews.am",
  image: SCREENSHOT,
  startedAt: "2025-01-15T00:00:00.000Z",
  endedAt: null,
} as unknown as ProjectCardData & { url: string };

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

  it("fills a captioned post card with a 1:1 picture, while matting a 1:1 album cover", () => {
    const postHtml = renderToStaticMarkup(<GridCardPostFull post={post} />);
    expect(frames(postHtml)[0]).toContain('data-fit="fill"');
    expect(postHtml).not.toContain("media-mat");

    const albumCardHtml = renderToStaticMarkup(
      <GridCardActivityFull
        activity={{ ...activity, reference: albumReference }}
      />
    );
    expect(frames(albumCardHtml)[0]).toContain('data-fit="mat"');
    expect(albumCardHtml.match(MAT)).toHaveLength(1);
  });

  it("gives a reference card a row per reference", () => {
    const html = renderToStaticMarkup(
      <GridCardReferences references={[reference]} />
    );
    expect(html).toContain("--grid-internal-rows:1");
  });

  it("treats person references as pictures and other references as objects", () => {
    const rowsHtml = renderToStaticMarkup(
      <GridCardReferences references={[reference, personReference]} />
    );
    const [coverRow, personRow] = frames(rowsHtml);
    expect(coverRow).toContain('data-fit="mat"');
    expect(personRow).toContain('data-fit="fill"');

    const personHeroHtml = renderToStaticMarkup(
      <GridCardHeroReference reference={personReference} />
    );
    expect(frames(personHeroHtml)[0]).toContain('data-fit-g2="fill"');
    expect(personHeroHtml).not.toContain("media-mat");

    const previewHtml = renderToStaticMarkup(
      <GridCardActivitiesPreview
        activities={[
          activity,
          { ...activity, id: 21, reference: personReference },
        ]}
      />
    );
    const [coverThumb, personThumb] = frames(previewHtml);
    expect(coverThumb).toContain('data-fit="mat"');
    expect(personThumb).toContain('data-fit="fill"');

    const leadHtml = renderToStaticMarkup(
      <GridCardActivityLead
        activity={{ ...activity, reference: albumReference }}
      />
    );
    // 1:1 object in 16:9 phone lead loses 44% -> matted; in 1.1 g2 -> fills.
    expect(frames(leadHtml)[0]).toContain('data-fit="mat"');
    expect(frames(leadHtml)[0]).toContain('data-fit-g2="fill"');
  });

  it("keeps project screenshots whole as objects across hero, lead and related thumbnails", () => {
    const heroHtml = renderToStaticMarkup(
      <GridCardProjectHero project={project} />
    );
    expect(frames(heroHtml)[0]).toContain('data-fit="fill"');
    expect(frames(heroHtml)[0]).toContain('data-fit-g2="mat"');
    expect(heroHtml.match(MAT)).toHaveLength(1);

    const leadHtml = renderToStaticMarkup(
      <GridCardProject lead={true} project={project} />
    );
    expect(frames(leadHtml)[0]).toContain('data-fit="fill"');
    expect(frames(leadHtml)[0]).toContain('data-fit-g2="mat"');

    const relatedHtml = renderToStaticMarkup(
      <GridCardRelatedProjects projects={[project]} />
    );
    expect(frames(relatedHtml)[0]).toContain('data-fit="mat"');
  });

  it("builds the mat from the picture's own src and srcset, decoratively", () => {
    const html = renderToStaticMarkup(
      <Media
        className="media-frame"
        frame={MEDIA_FRAMES.caption}
        priority={true}
        resource={COVER}
        subject="object"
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

  it("mounts match graphics whole on the ambient blurred mat without overlaying credit text", () => {
    const creditNote =
      "Club crests and Premier League wordmark used for identification.";
    const matchReference = {
      id: 138,
      slug: "newcastle-united-vs-manchester-united-2026-12-02",
      title: "Newcastle United vs Manchester United",
      type: "match",
      image: { ...COVER, credit: creditNote },
      kickoff: "2026-12-02T20:15:00.000Z",
    } as unknown as Reference;
    const matchActivity = {
      ...activity,
      id: 84,
      reference: matchReference,
    } as unknown as Activity;

    for (const rendered of [
      renderToStaticMarkup(
        <GridCardHeroReference reference={matchReference} />
      ),
      renderToStaticMarkup(<GridCardActivityFull activity={matchActivity} />),
      renderToStaticMarkup(<GridCardActivityLead activity={matchActivity} />),
      renderToStaticMarkup(
        <GridCardActivitiesPreview activities={[matchActivity]} />
      ),
      renderToStaticMarkup(
        <GridCardReferences references={[matchReference]} />
      ),
    ]) {
      expect(frames(rendered)[0]).not.toContain('data-ground="logo"');
      expect(rendered).toContain("media-mat");
      expect(rendered).not.toContain(creditNote);
    }
  });

  it("treats place and event references as editorial pictures while keeping organizations on the logo mat", () => {
    const placeReference = {
      id: 140,
      slug: "cascade-yerevan",
      title: "Cascade Complex",
      type: "place",
      image: WIDESCREEN,
    } as unknown as Reference;
    const eventReference = {
      id: 62,
      slug: "vardavar",
      title: "Vardavar",
      type: "event",
      image: WIDESCREEN,
    } as unknown as Reference;
    const orgReference = {
      id: 100,
      slug: "premier-league",
      title: "Premier League",
      type: "organization",
      image: SQUARE,
    } as unknown as Reference;

    const placeHero = renderToStaticMarkup(
      <GridCardHeroReference reference={placeReference} />
    );
    expect(frames(placeHero)[0]).toContain('data-fit-g2="fill"');
    expect(placeHero).not.toContain("media-mat");

    const eventHero = renderToStaticMarkup(
      <GridCardHeroReference reference={eventReference} />
    );
    expect(frames(eventHero)[0]).toContain('data-fit-g2="fill"');
    expect(eventHero).not.toContain("media-mat");

    const orgHero = renderToStaticMarkup(
      <GridCardHeroReference reference={orgReference} />
    );
    expect(frames(orgHero)[0]).toContain('data-ground="logo"');
  });
});
