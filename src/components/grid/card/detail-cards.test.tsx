import { readFileSync } from "node:fs";
import path from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { QuoteBlock } from "@/blocks/Quote/component";
import { GridCardActivitiesPreview } from "@/components/grid/card/activity/grid-card-activities-preview";
import { GridCardActivityEntry } from "@/components/grid/card/activity/grid-card-activity-entry";
import { GridCardActivityFull } from "@/components/grid/card/activity/grid-card-activity-full";
import { GridCardActivityLead } from "@/components/grid/card/activity/grid-card-activity-lead";
import { GridCardActivityLedger } from "@/components/grid/card/activity/grid-card-activity-ledger";
import { GridCardActivityReview } from "@/components/grid/card/activity/grid-card-activity-review";
import { GridCardArchiveTitle } from "@/components/grid/card/archive-title";
import { GridCardHeroReference } from "@/components/grid/card/hero/reference-hero";
import { GridCardProjectHero } from "@/components/grid/card/project";
import {
  GridCardProjectFacts,
  GridCardRelatedProjects,
  ProjectCaseStudy,
} from "@/components/grid/card/project/details";
import { topicIndexCardCount } from "@/components/grid/card/topic-index";
import { GridCardUser } from "@/components/grid/card/user";
import { SiteFooter } from "@/components/grid/site-footer";
import type { Activity, Project, Reference } from "@/payload-types";
import type { PublicProfile } from "@/utilities/get-lyovson-profile";
import type { ProjectCardData } from "@/utilities/get-projects";
import { getRelatedLists } from "@/utilities/reference-links";

// Rich text pulls in embeds' stylesheets, which node can't load; these
// cards' anatomy doesn't depend on it.
vi.mock("@/components/RichText", () => ({ default: () => null }));

// A detail page's cards are set in type, as the archive cards are: no
// dashboard of icon tiles (a seal tile, a tile of person icons, a date
// tile; icon rows in panels), but a label line, a centre and a byline.

const rafa = { id: 1, name: "Rafa Lyóvson", username: "rafa" };
const jess = { id: 2, name: "Jess Lyóvson", username: "jess" };

const activity = {
  id: 20,
  slug: "ted-lasso",
  activityType: "watch",
  reference: { id: 5, slug: "ted-lasso", title: "Ted Lasso", type: "tvShow" },
  participants: [rafa, jess],
  finishedAt: "2026-10-07T00:00:00.000Z",
  notes: null,
} as unknown as Activity;

const project = {
  id: 30,
  slug: "avenews",
  name: "AveNews",
  client: "RoadCorp",
  role: "Concept, design, engineering",
  startedAt: "2025-01-15T00:00:00.000Z",
  endedAt: null,
} as unknown as Project;

const related = {
  id: 31,
  slug: "bagaran",
  name: "Bagaran",
  image: null,
  startedAt: "2025-03-01T00:00:00.000Z",
  endedAt: null,
} as unknown as ProjectCardData;

/** Lucide icons render with a `lucide` class; ornaments don't. */
const LUCIDE_ICON = /class="lucide[\s"]/u;
const PANEL = /class="[^"]*\bsurface-panel\b/gu;
const ROW_THREE_TILE = /col-start-\d col-end-\d row-start-3 row-end-4/u;
const ACTIVE_MATCH_LEDGER_LINK =
  /<a[^>]*activity-seal-panel--active[^>]*data-reference-tone="match"/u;

const html = (card: ReactElement) => renderToStaticMarkup(card);

describe("detail cards carry no icon-tile anatomy", () => {
  it("a reference's entry is one well: label line, centre, byline", () => {
    const markup = html(<GridCardActivityEntry activity={activity} />);
    expect(markup).not.toMatch(LUCIDE_ICON);
    expect(markup).not.toMatch(ROW_THREE_TILE);
    expect(markup.match(PANEL)).toHaveLength(1);
    expect(markup).toContain("card-caption-label");
    expect(markup).toContain("Watched");
    expect(markup).toContain(">Rafa</a>");
    expect(markup).toContain(">Jess</a>");
  });

  it("a review is a quotation signed beneath, with no person or score tiles", () => {
    const markup = html(
      <GridCardActivityReview
        review={{ lyovson: rafa as never, note: "Funny and kind.", rating: 9 }}
      />
    );
    expect(markup).not.toContain("lucide-user");
    expect(markup).not.toContain("review-score-panel");
    expect(markup).not.toMatch(ROW_THREE_TILE);
    expect(markup).toContain("review-signature");
    expect(markup).toContain('aria-label="9 out of 10"');
  });

  it("a short note sits under the finish day; a report takes its place", () => {
    const withNode = (node: object) =>
      html(
        <GridCardActivityEntry
          activity={
            {
              ...activity,
              notes: { root: { type: "root", children: [node] } },
            } as unknown as Activity
          }
        />
      );
    const withNote = (text: string) =>
      withNode({ type: "paragraph", children: [{ type: "text", text }] });
    const remark = withNote("With Lili.");
    expect(remark).toContain("register-entry-date");
    expect(remark).toContain("register-entry-notes");
    expect(remark).not.toContain("register-entry-notes--report");

    const report = withNote("Full time. ".repeat(20));
    expect(report).toContain("register-entry-notes--report");
    expect(report).not.toContain("register-entry-date");

    expect(withNote(" ")).not.toContain("register-entry-notes");
    // A note of one picture, with no text of its own.
    expect(
      withNode({ type: "block", fields: { blockType: "mediaBlock" } })
    ).toContain("register-entry-notes");
  });

  it("a review speaks as large as its length allows, and is never cut", () => {
    const voice = (note: string) =>
      html(
        <GridCardActivityReview review={{ lyovson: rafa as never, note }} />
      );
    expect(voice("Funny and kind.")).toContain("text-xl");
    expect(voice("Funny. ".repeat(30))).toContain("text-lg");
    const long = `${"Funny. ".repeat(120)}The end.`;
    expect(voice(long)).toContain("The end.");
  });

  it("a project's facts are a colophon, not icon rows", () => {
    const markup = html(<GridCardProjectFacts project={project} />);
    expect(markup).not.toMatch(LUCIDE_ICON);
    expect(markup).not.toContain("surface-row");
    expect(markup).toContain("colophon");
    expect(markup).toContain("RoadCorp");
  });

  it("a related project without a picture shows its initial, not an icon", () => {
    const markup = html(<GridCardRelatedProjects projects={[related]} />);
    expect(markup).not.toMatch(LUCIDE_ICON);
    expect(markup).toContain("woodcut-initial");
  });

  it("illuminates a targeted activity entry with the gilt ring token and carries the work's title", () => {
    const markup = html(<GridCardActivityEntry activity={activity} />);
    expect(markup).toContain("target:ring-ring");
    expect(markup).not.toContain("target:ring-current");
    expect(markup).toContain("Ted Lasso");
  });

  it("exposes profile wayfinding links on GridCardUser and links the bio plate back to the profile", () => {
    const profile = {
      id: 1,
      name: "Rafa Lyóvson",
      username: "rafa",
      quote: "Monitoring the situation since 1991",
      font: "mono",
      avatar: null,
      socialLinks: [],
    } as unknown as PublicProfile;
    const heroHtml = html(<GridCardUser user={profile} />);
    expect(heroHtml).not.toContain("<h2");
    expect(heroHtml).toContain('href="/rafa/bio"');
    expect(heroHtml).toContain('href="/rafa/posts"');
    expect(heroHtml).toContain('href="/rafa/activities"');
    expect(heroHtml).toContain('href="/rafa/contact"');

    const plateHtml = html(
      <GridCardArchiveTitle
        eyebrow="Rafa Lyóvson"
        eyebrowHref="/rafa"
        slot="profilePlate"
        title="Bio"
      />
    );
    expect(plateHtml).toContain('href="/rafa"');

    const bioPageSource = readFileSync(
      path.resolve(process.cwd(), "src/app/(frontend)/[lyovson]/bio/page.tsx"),
      "utf8"
    );
    expect(bioPageSource).toContain("eyebrowHref={lyovsonRoute(username)}");
  });

  it("separates a topic band's back link and eyebrow with a gilt lozenge", () => {
    const markup = html(
      <GridCardArchiveTitle
        back={{ href: "/topics", label: "All topics" }}
        eyebrow="Topic"
        status="6 posts"
        title="Tech"
      />
    );
    expect(markup).toContain("archive-head-sep");
  });

  it("spaces case-study sections with the grid spacing token rather than stacked gap-10 and margins", () => {
    const markup = html(
      <ProjectCaseStudy
        sections={[
          { id: "1", heading: "Problem", content: {} as never },
          { id: "2", heading: "Design", content: {} as never },
        ]}
      />
    );
    expect(markup).not.toContain("gap-10");
    expect(markup).toContain("gap-(--grid-section-gap)");
  });

  it("includes a Projects back link and visible h1 on GridCardProjectHero", () => {
    const markup = html(
      <GridCardProjectHero
        project={{ ...related, description: "Desc", url: null }}
      />
    );
    expect(markup).toContain("hero-back-link");
    expect(markup).toContain('href="/projects"');
    expect(markup).toContain("<h1 ");
    expect(markup).not.toContain("<h2 ");
  });

  it("packs 10 topics into 3 full-row index cards without sparse voids", () => {
    expect(topicIndexCardCount(10)).toBe(3);
    expect(topicIndexCardCount(4)).toBe(1);
    expect(topicIndexCardCount(12)).toBe(3);
    expect(topicIndexCardCount(13)).toBe(6);
  });

  it("sets QuoteBlock in a 2-column grid instead of a float so multi-line quotes never snap left", () => {
    const markup = html(
      <QuoteBlock
        attribution="Test"
        blockType="quote"
        id="quote-1"
        quote={{ root: { children: [] } } as never}
      />
    );
    expect(markup).not.toContain("float-start");
    expect(markup).toContain("grid-cols-[auto_minmax(0,1fr)]");
  });

  it("renders the closing colophon SiteFooter as a grid card with compact crest and site links", () => {
    const markup = html(<SiteFooter />);
    expect(markup).toContain("grid-card");
    expect(markup).toContain("surface-card");
    expect(markup).toContain("surface-plate");
    expect(markup).toContain("site-footer");
    expect(markup).toContain("h-8 w-7");
    expect(markup).not.toContain("h-[150px]");
    expect(markup).toContain('href="/about"');
    expect(markup).toContain('href="/now"');
    expect(markup).toContain('href="/contact"');
    expect(markup).toContain('href="/topics"');
    expect(markup).toContain('href="/feed.xml"');
    expect(markup).toContain('href="/privacy-policy"');
  });

  it("renders match references with Match eyebrow, Trophy icon, competition metadata, and gated final score", () => {
    const premierLeague = {
      id: 100,
      slug: "premier-league",
      title: "Premier League",
      type: "organization",
    } as unknown as Reference;
    const newcastle = {
      id: 101,
      slug: "newcastle-united",
      title: "Newcastle United",
      type: "organization",
    } as unknown as Reference;
    const manUnited = {
      id: 102,
      slug: "manchester-united",
      title: "Manchester United",
      type: "organization",
    } as unknown as Reference;
    const liveMatch = {
      id: 138,
      slug: "newcastle-united-vs-manchester-united-2026-12-02",
      title: "Newcastle United vs Manchester United",
      type: "match",
      competition: premierLeague,
      home: newcastle,
      away: manUnited,
      round: "Matchday 13",
      venue: "St. James' Park",
      kickoff: "2026-12-02T20:15:00.000Z",
      status: "live",
      scoreHome: 2,
      scoreAway: 1,
      image: null,
    } as unknown as Reference;
    const finalMatch = { ...liveMatch, status: "final" } as Reference;

    const liveHero = html(<GridCardHeroReference reference={liveMatch} />);
    expect(liveHero).toContain(">Match<");
    expect(liveHero).toContain("Newcastle United vs Manchester United");
    expect(liveHero).toContain('href="/references/premier-league"');
    expect(liveHero).toContain("Matchday 13");
    expect(liveHero).toContain("St. James&#x27; Park");
    expect(liveHero).toContain("lucide-trophy");
    expect(liveHero).not.toContain("2–1");

    const finalHero = html(<GridCardHeroReference reference={finalMatch} />);
    expect(finalHero).toContain("2–1");
    expect(finalHero).toContain(">Final<");

    const liveActivity = {
      id: 84,
      slug: "newcastle-united-vs-manchester-united-2026-12-02",
      activityType: "watch",
      reference: liveMatch,
      participants: [rafa, jess],
      startedAt: "2026-12-02T20:15:00.000Z",
      finishedAt: "2026-12-02T20:15:00.000Z",
    } as unknown as Activity;
    const finalActivity = {
      ...liveActivity,
      reference: finalMatch,
    } as Activity;

    const leadHtml = html(<GridCardActivityLead activity={liveActivity} />);
    const leadText = leadHtml.replace(/<[^>]+>/gu, "");
    expect(leadHtml).toContain("lucide-trophy");
    expect(leadHtml).not.toContain("lucide-film");
    expect(leadText).toContain(
      "Premier League · Matchday 13 · St. James&#x27; Park"
    );
    expect(leadHtml).not.toContain("2–1");

    const finalLeadHtml = html(
      <GridCardActivityLead activity={finalActivity} />
    );
    expect(finalLeadHtml).toContain("2–1");

    const fullHtml = html(<GridCardActivityFull activity={finalActivity} />);
    const fullText = fullHtml.replace(/<[^>]+>/gu, "");
    expect(fullText).toContain(
      "2–1 · Premier League · Matchday 13 · St. James&#x27; Park"
    );

    const previewHtml = html(
      <GridCardActivitiesPreview activities={[liveActivity]} />
    );
    expect(previewHtml).toContain("lucide-trophy");
    expect(previewHtml).not.toContain("lucide-film");

    const matchLists = getRelatedLists(liveMatch);
    expect(matchLists).toEqual([
      {
        items: [
          { note: "Home", reference: newcastle },
          { note: "Away", reference: manUnited },
        ],
        label: "Teams",
      },
    ]);

    const clubHub = {
      ...newcastle,
      homeMatches: { docs: [finalMatch] },
      awayMatches: { docs: [finalMatch] },
    } as unknown as Reference;
    const clubLists = getRelatedLists(clubHub);
    expect(clubLists).toHaveLength(1);
    expect(clubLists[0]?.label).toBe("Matches");
    expect(clubLists[0]?.items).toHaveLength(1);
    expect(clubLists[0]?.items[0]?.note).toContain("Home");
  });

  it("picks context-aware activity icons and surfaces place/event metadata and activity context", () => {
    const audiobookActivity = {
      ...activity,
      id: 90,
      activityType: "listen",
      context: "Unabridged",
      reference: {
        id: 50,
        slug: "cibola-burn",
        title: "Cibola Burn",
        type: "book",
      },
    } as unknown as Activity;
    const tvActivity = {
      ...activity,
      id: 91,
      activityType: "watch",
      context: "Season 3",
      reference: {
        id: 51,
        slug: "ted-lasso",
        title: "Ted Lasso",
        type: "tvShow",
      },
    } as unknown as Activity;
    const eventRef = {
      id: 62,
      slug: "vardavar",
      title: "Vardavar",
      type: "event",
      venue: "Republic Square",
      location: "Yerevan, Armenia",
    } as unknown as Reference;
    const eventActivity = {
      ...activity,
      id: 92,
      activityType: "visit",
      reference: eventRef,
    } as unknown as Activity;

    const audioPreview = html(
      <GridCardActivitiesPreview activities={[audiobookActivity]} />
    );
    expect(audioPreview).toContain("lucide-headphones");
    expect(audioPreview).not.toContain("lucide-music");

    const tvLead = html(<GridCardActivityLead activity={tvActivity} />);
    expect(tvLead).toContain("lucide-tv");
    expect(tvLead).toContain("Season 3");

    const tvEntry = html(<GridCardActivityEntry activity={tvActivity} />);
    expect(tvEntry).toContain("Season 3");

    const tvFull = html(<GridCardActivityFull activity={tvActivity} />);
    expect(tvFull.replace(/<[^>]+>/gu, "")).toContain("Season 3");

    const eventHero = html(<GridCardHeroReference reference={eventRef} />);
    expect(eventHero).toContain(">Event<");
    expect(eventHero).toContain("Republic Square · Yerevan, Armenia");
    expect(eventHero).toContain("lucide-ticket");

    const eventPreview = html(
      <GridCardActivitiesPreview activities={[eventActivity]} />
    );
    expect(eventPreview).toContain("lucide-ticket");
  });

  it("renders kind-based ledger, paired verb/kind eyebrows, ratings, revisits, abandoned status, and series progress", () => {
    const ledgerHtml = html(
      <GridCardActivityLedger
        activeKind="match"
        kindCounts={{ book: 45, match: 1, movie: 16, tvShow: 10, videoGame: 4 }}
        years={[
          { count: 60, year: 2026 },
          { count: 20, year: 2025 },
        ]}
      />
    );
    expect(ledgerHtml).toContain("Browse · Filtered");
    expect(ledgerHtml).toContain('href="/activities/kind/books"');
    expect(ledgerHtml).toContain('href="/activities/year/2026"');
    expect(ledgerHtml).toContain('href="/references"');
    expect(ledgerHtml).toMatch(ACTIVE_MATCH_LEDGER_LINK);

    const ratedActivity = {
      ...activity,
      id: 95,
      reviews: [{ lyovson: rafa, note: "Brilliant", rating: 9 }],
    } as unknown as Activity;
    const fullHtml = html(<GridCardActivityFull activity={ratedActivity} />);
    expect(fullHtml).toContain("TV Show");
    expect(fullHtml).toContain("9/10");

    const rewatchEntry = html(
      <GridCardActivityEntry activity={activity} revisit={true} />
    );
    expect(rewatchEntry).toContain("Rewatched");

    const abandonedEntry = html(
      <GridCardActivityEntry
        activity={{
          ...activity,
          abandoned: true,
          finishedAt: null,
        }}
      />
    );
    expect(abandonedEntry).toContain("Set aside");
    expect(abandonedEntry).not.toContain("Still under way");

    const seriesHero = html(
      <GridCardHeroReference
        reference={
          {
            id: 40,
            slug: "the-expanse",
            title: "The Expanse",
            type: "series",
            url: "https://www.wikidata.org/wiki/Q23015772",
            grokipediaUrl:
              "https://grokipedia.com/page/The_Expanse_(novel_series)",
          } as unknown as Reference
        }
        seriesProgress={{ logged: 5, total: 9 }}
      />
    );
    expect(seriesHero).toContain("5 of 9 logged");
    expect(seriesHero).toContain(
      'href="https://www.wikidata.org/wiki/Q23015772"'
    );
    expect(seriesHero).toContain(
      'href="https://grokipedia.com/page/The_Expanse_(novel_series)"'
    );
    expect(seriesHero).toContain("grokipedia.com");

    const deduplicatedHero = html(
      <GridCardHeroReference
        reference={
          {
            id: 41,
            slug: "dune",
            title: "Dune",
            type: "book",
            url: "https://grokipedia.com/page/Dune_(novel)",
            grokipediaUrl: "https://grokipedia.com/page/Dune_(novel)",
          } as unknown as Reference
        }
      />
    );
    expect(
      deduplicatedHero.match(/grokipedia\.com\/page\/Dune_\(novel\)/gu)
    ).toHaveLength(1);
  });
});
