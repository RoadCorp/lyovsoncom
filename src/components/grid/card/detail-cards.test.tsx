import { readFileSync } from "node:fs";
import path from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { GridCardActivityEntry } from "@/components/grid/card/activity/grid-card-activity-entry";
import { GridCardActivityReview } from "@/components/grid/card/activity/grid-card-activity-review";
import { GridCardArchiveTitle } from "@/components/grid/card/archive-title";
import {
  GridCardProjectFacts,
  GridCardRelatedProjects,
  ProjectCaseStudy,
} from "@/components/grid/card/project/details";
import { GridCardUser } from "@/components/grid/card/user";
import type { Activity, Project } from "@/payload-types";
import type { PublicProfile } from "@/utilities/get-lyovson-profile";
import type { ProjectCardData } from "@/utilities/get-projects";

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
});
