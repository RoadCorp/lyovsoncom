import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GridCard } from "./card";
import type { CheckedBreakpoint, GridRect } from "./layout";
import {
  findOverlappingSlots,
  GRID_BREAKPOINTS,
  GRID_CARD_ROWS,
  GRID_HERO_PANELS,
  GRID_LEAD_PANELS,
  GRID_SLOT_GEOMETRY,
  GRID_SLOTS,
  getPostRailItemClass,
  LEAD_BELOW_HEAD,
  PROFILE_PAGE_HERO,
} from "./layout";
import { ProfileSkeleton } from "./skeleton/profile-skeleton";

const BREAKPOINTS: CheckedBreakpoint[] = ["g1", "g2", "g3", "g4"];
const G2_COL_START_RE = /g2:col-start-(?<colStart>\d+)/u;
const G2_COL_END_RE = /g2:col-end-(?<colEnd>\d+)/u;
const G2_ROW_START_RE = /g2:row-start-(?<rowStart>\d+)/u;
const COL_FOUR_RE = /grid-column:\s*4\s*\/\s*5/u;
const TOPIC_INDEX_RULE_RE = /\.topic-index\s*\{[^}]*\}/su;

function rectFromPostRailClass(className: string): GridRect {
  const colStart = Number(className.match(G2_COL_START_RE)?.groups?.colStart);
  const colEnd = Number(className.match(G2_COL_END_RE)?.groups?.colEnd);
  const rowStart = Number(className.match(G2_ROW_START_RE)?.groups?.rowStart);

  if (!(colStart && colEnd && rowStart)) {
    throw new Error(`Missing g2 coordinates in: ${className}`);
  }

  return { colStart, colEnd, rowStart, rowEnd: rowStart + 1 };
}

/** A parted rail card's place from g3: its g3 lines over its g2 ones. */
function g3RectFromPostRailClass(className: string): GridRect {
  const g2 = rectFromPostRailClass(className);
  const line = (name: string) =>
    Number(className.match(new RegExp(`g3:${name}-(\\d+)`, "u"))?.[1]) ||
    undefined;
  const rowStart = line("row-start") ?? g2.rowStart;
  return {
    colStart: line("col-start") ?? g2.colStart,
    colEnd: line("col-end") ?? g2.colEnd,
    rowStart,
    rowEnd: line("row-end") ?? rowStart + 1,
  };
}

function getLayoutViolations(
  name: string,
  slots: { name: string; rect: GridRect }[],
  breakpoint: CheckedBreakpoint
): string[] {
  const violations: string[] = [];
  const maxColEnd = GRID_BREAKPOINTS[breakpoint].cols + 1;

  for (const item of slots) {
    if (item.rect.colStart < 1) {
      violations.push(`${name} @ ${breakpoint}: ${item.name} colStart < 1`);
    }
    if (item.rect.colEnd > maxColEnd) {
      violations.push(
        `${name} @ ${breakpoint}: ${item.name} colEnd > ${maxColEnd}`
      );
    }
    if (item.rect.colEnd <= item.rect.colStart) {
      violations.push(
        `${name} @ ${breakpoint}: ${item.name} colEnd <= colStart`
      );
    }
    if (item.rect.rowEnd <= item.rect.rowStart) {
      violations.push(
        `${name} @ ${breakpoint}: ${item.name} rowEnd <= rowStart`
      );
    }
  }

  for (const [first, second] of findOverlappingSlots(slots)) {
    violations.push(`${name} @ ${breakpoint}: ${first} overlaps ${second}`);
  }

  return violations;
}

describe("grid layout geometry", () => {
  it("keeps hero + body pages (bio, post skeleton) collision-free at every breakpoint", () => {
    const violations = BREAKPOINTS.flatMap((bp) =>
      getLayoutViolations(
        "bio / hero+body",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "hero", rect: GRID_SLOT_GEOMETRY.hero[bp] },
          { name: "bodyBelowHero", rect: GRID_SLOT_GEOMETRY.bodyBelowHero[bp] },
        ],
        bp
      )
    );
    expect(violations).toEqual([]);
  });

  it("keeps person contact page (nav + hero + 1x1 card below hero) collision-free", () => {
    const violations = BREAKPOINTS.flatMap((bp) =>
      getLayoutViolations(
        "person-contact",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "hero", rect: GRID_SLOT_GEOMETRY.hero[bp] },
          { name: "cardBelowHero", rect: GRID_SLOT_GEOMETRY.cardBelowHero[bp] },
        ],
        bp
      )
    );
    expect(violations).toEqual([]);
  });

  it("keeps post detail pages collision-free across all rail combinations", () => {
    const combinations = [
      { hasContents: false, hasReferences: false },
      { hasContents: true, hasReferences: false },
      { hasContents: false, hasReferences: true },
      { hasContents: true, hasReferences: true },
    ] as const;

    const violations: string[] = [];

    for (const flags of combinations) {
      for (const bp of BREAKPOINTS) {
        const items: { name: string; rect: GridRect }[] = [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "hero", rect: GRID_SLOT_GEOMETRY.hero[bp] },
          { name: "bodyBelowHero", rect: GRID_SLOT_GEOMETRY.bodyBelowHero[bp] },
        ];

        if (bp === "g2") {
          if (flags.hasContents) {
            items.push({
              name: "rail:contents",
              rect: rectFromPostRailClass(
                getPostRailItemClass("contents", flags)
              ),
            });
          }
          if (flags.hasReferences) {
            items.push({
              name: "rail:references",
              rect: rectFromPostRailClass(
                getPostRailItemClass("references", flags)
              ),
            });
          }
          items.push({
            name: "rail:related",
            rect: rectFromPostRailClass(getPostRailItemClass("related", flags)),
          });
        } else if (bp !== "g1" && flags.hasContents) {
          // From g3 a rail with contents parts: the contents beside the
          // body, the rest as end matter beneath it.
          for (const role of ["contents", "related"] as const) {
            items.push({
              name: `rail:${role}`,
              rect: g3RectFromPostRailClass(getPostRailItemClass(role, flags)),
            });
          }
          if (flags.hasReferences) {
            items.push({
              name: "rail:references",
              rect: g3RectFromPostRailClass(
                getPostRailItemClass("references", flags)
              ),
            });
          }
        } else {
          items.push({
            name: "postRail",
            rect: GRID_SLOT_GEOMETRY.postRail[bp],
          });
        }

        violations.push(
          ...getLayoutViolations(
            `post-detail(contents=${flags.hasContents},refs=${flags.hasReferences})`,
            items,
            bp
          )
        );
      }
    }

    expect(violations).toEqual([]);
  });

  it("keeps project case study pages (with and without gallery) collision-free", () => {
    const violations = BREAKPOINTS.flatMap((bp) => [
      ...getLayoutViolations(
        "case-study-with-gallery",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "hero", rect: GRID_SLOT_GEOMETRY.hero[bp] },
          {
            name: "caseStudyBody",
            rect: GRID_SLOT_GEOMETRY.caseStudyBody[bp],
          },
          {
            name: "caseStudyGallery",
            rect: GRID_SLOT_GEOMETRY.caseStudyGallery[bp],
          },
          {
            name: "caseStudyRail",
            rect: GRID_SLOT_GEOMETRY.caseStudyRail[bp],
          },
        ],
        bp
      ),
      ...getLayoutViolations(
        "case-study-without-gallery",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "hero", rect: GRID_SLOT_GEOMETRY.hero[bp] },
          {
            name: "caseStudyBody",
            rect: GRID_SLOT_GEOMETRY.caseStudyBody[bp],
          },
          {
            name: "caseStudyRailNoGallery",
            rect: GRID_SLOT_GEOMETRY.caseStudyRailNoGallery[bp],
          },
        ],
        bp
      ),
    ]);
    expect(violations).toEqual([]);
  });

  it("keeps reference hub and wide-top static pages collision-free", () => {
    const violations = BREAKPOINTS.flatMap((bp) => [
      ...getLayoutViolations(
        "reference-hub",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "hero", rect: GRID_SLOT_GEOMETRY.hero[bp] },
          {
            name: "referenceFirstEntry",
            rect: GRID_SLOT_GEOMETRY.referenceFirstEntry[bp],
          },
        ],
        bp
      ),
      ...getLayoutViolations(
        "wide-top",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "wideTop", rect: GRID_SLOT_GEOMETRY.wideTop[bp] },
        ],
        bp
      ),
    ]);
    expect(violations).toEqual([]);
  });

  it("keeps document and profile title-plate pages collision-free", () => {
    const violations = BREAKPOINTS.flatMap((bp) => [
      ...getLayoutViolations(
        "document",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "docTitle", rect: GRID_SLOT_GEOMETRY.docTitle[bp] },
          { name: "docRail", rect: GRID_SLOT_GEOMETRY.docRail[bp] },
          { name: "docBody", rect: GRID_SLOT_GEOMETRY.docBody[bp] },
        ],
        bp
      ),
      ...getLayoutViolations(
        "profile-page",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "hero", rect: PROFILE_PAGE_HERO[bp] },
          { name: "profilePlate", rect: GRID_SLOT_GEOMETRY.profilePlate[bp] },
          { name: "profileBody", rect: GRID_SLOT_GEOMETRY.profileBody[bp] },
        ],
        bp
      ),
    ]);
    expect(violations).toEqual([]);
  });

  it("keeps home / person activity preview rail and pagination collision-free on g2+", () => {
    const violations = (["g2", "g3", "g4"] as const).flatMap((bp) => [
      ...getLayoutViolations(
        "home-with-activities-rail",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          {
            name: "activitiesPreviewRail",
            rect: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
          },
          {
            name: "activitiesPreviewPagination",
            rect: { colStart: 1, colEnd: 2, rowStart: 5, rowEnd: 6 },
          },
        ],
        bp
      ),
      ...getLayoutViolations(
        "lyovson-feed-with-activities-rail",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "hero", rect: GRID_SLOT_GEOMETRY.hero[bp] },
          {
            name: "activitiesPreviewRail",
            rect: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
          },
          {
            name: "activitiesPreviewPagination",
            rect: { colStart: 1, colEnd: 2, rowStart: 5, rowEnd: 6 },
          },
        ],
        bp
      ),
    ]);
    expect(violations).toEqual([]);
  });

  it("keeps listings that open on a lead spread collision-free on g2+", () => {
    const violations = (["g2", "g3", "g4"] as const).flatMap((bp) => [
      ...getLayoutViolations(
        "archive-lead",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "lead", rect: GRID_SLOT_GEOMETRY.lead[bp] },
        ],
        bp
      ),
      ...getLayoutViolations(
        "home",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "lead", rect: GRID_SLOT_GEOMETRY.lead[bp] },
          {
            name: "activitiesPreviewRail",
            rect: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
          },
        ],
        bp
      ),
      ...getLayoutViolations(
        "archive-lead-below-head",
        [
          { name: "nav", rect: GRID_SLOT_GEOMETRY.nav[bp] },
          { name: "lead", rect: LEAD_BELOW_HEAD[bp] },
        ],
        bp
      ),
    ]);
    expect(violations).toEqual([]);
  });

  it("sets the newest entry beside the nav at every width with a second column", () => {
    for (const bp of ["g2", "g3", "g4"] as const) {
      expect(GRID_SLOT_GEOMETRY.lead[bp]).toMatchObject({
        colStart: 2,
        rowStart: 1,
      });
    }
  });

  it("defines every GRID_SLOTS and GRID_HERO_PANELS class in _styles/grid.css imported by globals.css", () => {
    const globalsCss = readFileSync(
      resolve(process.cwd(), "src/app/(frontend)/globals.css"),
      "utf8"
    );
    const gridCss = readFileSync(
      resolve(process.cwd(), "src/app/(frontend)/_styles/grid.css"),
      "utf8"
    );

    expect(globalsCss).toContain('@import "./_styles/grid.css";');

    for (const className of [
      ...Object.values(GRID_SLOTS),
      ...Object.values(GRID_HERO_PANELS),
      ...Object.values(GRID_LEAD_PANELS),
    ]) {
      expect(
        gridCss,
        `Missing .${className} rule in _styles/grid.css`
      ).toContain(`.${className}`);
    }

    expect(GRID_CARD_ROWS).toEqual([
      "row-start-1 row-end-2",
      "row-start-2 row-end-3",
      "row-start-3 row-end-4",
    ]);
  });
});

describe("GridCard rendering optimization", () => {
  it("omits inline style attributes by default", () => {
    const html = renderToStaticMarkup(<GridCard>Card</GridCard>);
    expect(html).not.toContain("style=");
    expect(html).toContain("grid-card--default");
  });

  it("applies semantic slot and content variant classes cleanly", () => {
    const html = renderToStaticMarkup(
      <GridCard slot="bodyBelowHero" variant="content">
        Prose
      </GridCard>
    );
    expect(html).not.toContain("style=");
    expect(html).toContain("grid-card--content");
    expect(html).toContain("grid-slot-body-below-hero");
  });

  it("emits CSS custom property inline styles only when cols or rows are explicitly set", () => {
    const html = renderToStaticMarkup(
      <GridCard cols={2} rows={2}>
        Cells
      </GridCard>
    );
    expect(html).toContain("--grid-internal-cols:2");
    expect(html).toContain("--grid-internal-rows:2");
  });

  it("renders ProfileSkeleton with full hero media and stage panels", () => {
    const html = renderToStaticMarkup(<ProfileSkeleton />);
    expect(html).toContain(GRID_SLOTS.hero);
    expect(html).toContain(GRID_HERO_PANELS.media);
    expect(html).toContain(GRID_HERO_PANELS.stage);
    expect(html).not.toContain("style=");
  });

  it("caps /contact and /references/<slug> to three columns at g4 and keeps referenceFirstEntry in col 1", () => {
    const gridCss = readFileSync(
      resolve(process.cwd(), "src/app/(frontend)/_styles/grid.css"),
      "utf8"
    );
    const contactPage = readFileSync(
      resolve(process.cwd(), "src/app/(frontend)/contact/page.tsx"),
      "utf8"
    );
    const referenceHero = readFileSync(
      resolve(
        process.cwd(),
        "src/components/grid/card/hero/reference-hero.tsx"
      ),
      "utf8"
    );
    expect(contactPage).toContain("grid-width-3");
    expect(referenceHero).toContain("grid-width-3");
    expect(GRID_SLOT_GEOMETRY.referenceFirstEntry.g4).toEqual({
      colStart: 1,
      colEnd: 2,
      rowStart: 2,
      rowEnd: 3,
    });
    expect(gridCss).not.toMatch(COL_FOUR_RE);
  });

  it("top-aligns card bodies on /contact and /topics, sizes topic index cards to content on phones, and keeps phone 2x2 link-lines tight", () => {
    const cardsCss = readFileSync(
      resolve(process.cwd(), "src/app/(frontend)/_styles/cards.css"),
      "utf8"
    );
    const contactPage = readFileSync(
      resolve(process.cwd(), "src/app/(frontend)/contact/page.tsx"),
      "utf8"
    );
    const aboutPage = readFileSync(
      resolve(process.cwd(), "src/app/(frontend)/about/page.tsx"),
      "utf8"
    );
    const topicIndex = readFileSync(
      resolve(process.cwd(), "src/components/grid/card/topic-index/index.tsx"),
      "utf8"
    );
    // /contact: top-aligned link list (mt-auto footer, no justify-between centering) and consistent JSON Feed label.
    expect(contactPage).not.toContain('jsonLabel="JSON"');
    expect(contactPage).toContain("hero-footer mt-auto");
    // /topics: top-aligned entries and content-sized below g2.
    const topicRule = cardsCss.match(TOPIC_INDEX_RULE_RE)?.[0] ?? "";
    expect(topicRule).toContain("align-content: start;");
    expect(topicIndex).toContain('variant="content"');
    // Phone 2x2 link-line pairs odd/even columns inward around the lozenge axis.
    expect(cardsCss).toContain("li:nth-child(odd)");
    expect(cardsCss).toContain("li:nth-child(even)");
    // /about: Jess's tagline is not truncated to one line.
    expect(aboutPage).toContain("line-clamp-none");
  });
});
