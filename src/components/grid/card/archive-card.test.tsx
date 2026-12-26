import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GridCardActivitiesPreview } from "@/components/grid/card/activity/grid-card-activities-preview";
import { GridCardActivityFull } from "@/components/grid/card/activity/grid-card-activity-full";
import { GridCardPostFull } from "@/components/grid/card/post/grid-card-post-full";
import { GridCardProject } from "@/components/grid/card/project";
import type { Activity, Media } from "@/payload-types";
import type { ProjectCardData } from "@/utilities/get-projects";
import type { PostSummary } from "@/utilities/post-summary";

// A square archive card is a picture over a caption: no rail panels, no
// icon rows, a one-line dek when there is something to say, and one tab
// stop, its title.

const IMAGE = {
  id: 1,
  alt: "A cover",
  url: "/media/cover.jpg",
  filename: "cover.jpg",
  mimeType: "image/jpeg",
  width: 1200,
  height: 800,
} as unknown as Media;

const rafa = { id: 1, name: "Rafa Lyóvson", username: "rafa" };
const jess = { id: 2, name: "Jess Lyóvson", username: "jess" };

const post = {
  id: 10,
  slug: "a-post",
  title: "A Post About Cards That Read Like a Contents Page",
  description: "Why a card is an entry, not a dashboard.",
  type: "article",
  publishedAt: "2026-11-01T00:00:00.000Z",
  featuredImage: IMAGE,
  populatedAuthors: [rafa],
  topics: [
    { id: 1, name: "Design", slug: "design" },
    { id: 2, name: "Tech", slug: "tech" },
  ],
  project: null,
} as unknown as PostSummary;

const reference = {
  id: 5,
  slug: "a-short-history",
  title: "A Short History of Nearly Everything",
  type: "book",
  creator: "Bill Bryson",
  year: 2003,
  image: IMAGE,
};

const activity = (reviews: Activity["reviews"]) =>
  ({
    id: 20,
    slug: "a-short-history",
    activityType: "read",
    reference,
    participants: [rafa, jess],
    reviews,
    finishedAt: "2026-11-02T00:00:00.000Z",
  }) as unknown as Activity;

const project = {
  id: 30,
  slug: "avenews",
  name: "Avenews",
  kind: "portfolio",
  description: "A daily Armenian news digest.",
  client: "Avenews",
  stack: ["Next.js", "Payload"],
  url: "https://www.avenews.am",
  image: IMAGE,
  startedAt: "2025-01-15T00:00:00.000Z",
  endedAt: null,
} as unknown as ProjectCardData;

const LINK = /<a\b[^>]*>/gu;
const TAB_STOP = /tabindex="-1"/u;
const HREF = /href="(?<href>[^"]*)"/u;
const DEK = /class="card-dek"[^>]*>(?<markup>.*?)<\/p>/u;
const CARD_EYEBROW = /class="card-eyebrow"[^>]*>(?<text>[^<]*)</u;
const TAG = /<[^>]+>/gu;
const EYEBROW_TIME = /<time[^>]*class="[^"]*\btype-eyebrow\b[^"]*"/u;

function render(card: ReactElement) {
  const html = renderToStaticMarkup(card);
  const tabStops = (html.match(LINK) ?? []).filter(
    (tag) => !TAB_STOP.test(tag)
  );
  return { html, tabStops };
}

function dek(html: string) {
  const markup = html.match(DEK)?.groups?.markup;
  return markup?.replace(TAG, "");
}

describe("square archive cards", () => {
  const cases = [
    ["post", <GridCardPostFull key="post" post={post} />],
    [
      "activity",
      <GridCardActivityFull
        activity={activity([{ lyovson: 1, note: "Funny and humbling." }])}
        key="activity"
      />,
    ],
    ["project", <GridCardProject key="project" project={project} />],
  ] as const;

  it.each(cases)("a %s card has no metadata panels or icons", (_, card) => {
    const { html } = render(card);
    expect(html).not.toContain("surface-rail-panel");
    expect(html).not.toContain("surface-title-stage");
    expect(html).not.toContain("<svg");
  });

  it.each(cases)(
    "a %s card's first tab stop is the title's link, and every other destination is reachable",
    (_, card) => {
      const { html, tabStops } = render(card);
      const [, afterStop] = html.split(tabStops[0] ?? "");
      expect(afterStop?.split("</a>")[0]).toContain("<h2");
      // The picture repeats the title's link and stays out of the tab
      // order; the byline's people and topics go elsewhere, so they are in it.
      const hrefs = tabStops.map((tag) => tag.match(HREF)?.groups?.href);
      expect(new Set(hrefs).size).toBe(hrefs.length);
      const skipped = (html.match(LINK) ?? []).filter((tag) =>
        TAB_STOP.test(tag)
      );
      for (const tag of skipped) {
        expect(hrefs).toContain(tag.match(HREF)?.groups?.href);
      }
    }
  );

  it("a byline's person and topics are tab stops", () => {
    const { tabStops } = render(cases[0][1]);
    expect(tabStops.length).toBeGreaterThan(1);
  });

  it("sets a post's description as its dek", () => {
    expect(dek(render(cases[0][1]).html)).toBe(
      "Why a card is an entry, not a dashboard."
    );
  });

  it("sets a project's description as its dek", () => {
    expect(dek(render(cases[2][1]).html)).toBe("A daily Armenian news digest.");
  });

  it("sets an activity's first participant's note, else its maker and year", () => {
    expect(dek(render(cases[1][1]).html)).toBe("Funny and humbling.");
    const jessOnly = render(
      <GridCardActivityFull
        activity={activity([{ lyovson: 2, note: "Not Rafa's note." }])}
      />
    );
    expect(dek(jessOnly.html)).toBe("Bill Bryson · 2003");
  });

  it("names a post by what the archive does not already say", () => {
    const eyebrow = (summary: PostSummary) =>
      renderToStaticMarkup(<GridCardPostFull post={summary} />).match(
        CARD_EYEBROW
      )?.groups?.text;
    expect(eyebrow(post)).toBe("Design");
    expect(eyebrow({ ...post, type: "review" } as PostSummary)).toBe("review");
    expect(eyebrow({ ...post, topics: [] } as PostSummary)).toBe("article");
  });

  it("credits an activity to its people, not as if they wrote it", () => {
    const { html } = render(cases[1][1]);
    expect(html.replace(TAG, "")).not.toContain("by Rafa");
    expect(render(cases[0][1]).html.replace(TAG, "")).toContain("by Rafa");
  });

  it("leaves the dek out when there is nothing to say", () => {
    const { html } = render(
      <GridCardPostFull post={{ ...post, description: null }} />
    );
    expect(html).not.toContain("card-dek");
  });

  it("sets activity rail dates in mono eyebrow style matching cards", () => {
    const html = renderToStaticMarkup(
      <GridCardActivitiesPreview activities={[activity([])]} />
    );
    expect(html).toMatch(EYEBROW_TIME);
  });
});
