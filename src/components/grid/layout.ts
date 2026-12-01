/**
 * Single source of truth for the Lyóvson 400px archival card grid.
 *
 * Placement classes map directly to `.grid-slot-*` rules in
 * `src/app/(frontend)/_styles/grid.css` (imported by `globals.css`). Every page
 * composition and skeleton shares these slot names so layouts cannot drift or
 * collide across breakpoints.
 */

export const GRID_BREAKPOINTS = {
  g1: { minWidth: 420, cols: 1 },
  g2: { minWidth: 840, cols: 2 },
  g3: { minWidth: 1260, cols: 3 },
  g4: { minWidth: 1680, cols: 4 },
  g5: { minWidth: 2100, cols: 5 },
  g6: { minWidth: 2520, cols: 6 },
} as const;

export const GRID_SLOTS = {
  nav: "grid-slot-nav",
  hero: "grid-slot-hero",
  bodyBelowHero: "grid-slot-body-below-hero",
  cardBelowHero: "grid-slot-card-below-hero",
  wideTop: "grid-slot-wide-top",
  wideStack: "grid-slot-wide-stack",
  caseStudyBody: "grid-slot-case-study-body",
  caseStudyGallery: "grid-slot-case-study-gallery",
  caseStudyRail: "grid-slot-case-study-rail",
  caseStudyRailNoGallery: "grid-slot-case-study-rail-no-gallery",
  postRail: "grid-slot-post-rail",
  referenceFirstEntry: "grid-slot-reference-first",
  activitiesPreviewRail: "grid-slot-activities-rail",
  activitiesPreviewPagination: "grid-slot-activities-pagination",
  lead: "grid-slot-lead",
  activitiesRailBelowLead: "grid-slot-activities-rail-below-lead",
  activitiesPaginationBelowLead: "grid-slot-activities-pagination-below-lead",
  docTitle: "grid-slot-doc-title",
  docRail: "grid-slot-doc-rail",
  docBody: "grid-slot-doc-body",
  profilePlate: "grid-slot-profile-plate",
  profileBody: "grid-slot-profile-body",
} as const;

export type GridSlot = keyof typeof GRID_SLOTS;

/**
 * A listing's lead spread (`GridCardLead`): the picture on one side, the
 * title, standfirst and byline on the other; stacked on a phone.
 */
export const GRID_LEAD_PANELS = {
  media: "grid-lead-media",
  stage: "grid-lead-stage",
} as const;

export const GRID_HERO_PANELS = {
  media: "grid-hero-media",
  stage: "grid-hero-stage",
} as const;

/**
 * Static Tailwind v4 row-placement classes for 3-row list cards (related posts,
 * references, related projects, recent writing). Never interpolate row numbers
 * with template literals because Tailwind's static scanner cannot detect them.
 */
export const GRID_CARD_ROWS = [
  "row-start-1 row-end-2",
  "row-start-2 row-end-3",
  "row-start-3 row-end-4",
] as const;

export type PostRailRole = "contents" | "references" | "related";

export interface PostRailFlags {
  hasContents: boolean;
  hasReferences: boolean;
}

/**
 * On `g2` (2 columns), the post body spans both columns on row 3 so the left
 * rail splits: the first rail card fills the 1×1 slot beneath Nav (col 1, row 2)
 * and remaining rail cards flow cleanly beneath the body on row 4.
 *
 * From `g3`, a post with contents parts its rail too: the contents stay in
 * the nav's column and stick as the essay scrolls (they span the body's row
 * and the row after it, which bounds their travel), and the references and
 * related posts close the essay as end matter, side by side beneath the
 * body. Without contents the rail is a stack beneath the nav, as at g3 it
 * always was (`.grid-slot-post-rail`).
 */
export function getPostRailItemClass(
  role: PostRailRole,
  { hasContents, hasReferences }: PostRailFlags
): string {
  const stacked = "w-full g3:col-auto g3:row-auto";
  const endMatter = "w-full g3:row-start-3 g3:row-end-4";

  // Phones read the contents from a disclosure at the head of the essay.
  if (role === "contents") {
    return "post-rail-contents w-full hidden g2:block g2:col-start-1 g2:col-end-2 g2:row-start-2 g3:row-end-4 g3:sticky g3:top-(--grid-row-gap) g3:self-start";
  }

  if (role === "references") {
    return hasContents
      ? `${endMatter} g2:col-start-1 g2:col-end-2 g2:row-start-4 g3:col-start-2 g3:col-end-3`
      : `${stacked} g2:col-start-1 g2:col-end-2 g2:row-start-2`;
  }

  if (hasContents && hasReferences) {
    return `${endMatter} g2:col-start-2 g2:col-end-3 g2:row-start-4 g3:col-start-3 g3:col-end-4`;
  }
  if (hasContents) {
    return `${endMatter} g2:col-start-1 g2:col-end-2 g2:row-start-4 g3:col-start-2 g3:col-end-3`;
  }
  if (hasReferences) {
    return `${stacked} g2:col-start-1 g2:col-end-2 g2:row-start-4`;
  }
  return `${stacked} g2:col-start-1 g2:col-end-2 g2:row-start-2`;
}

export interface GridRect {
  colEnd: number;
  colStart: number;
  rowEnd: number;
  rowStart: number;
}

export type CheckedBreakpoint = "g1" | "g2" | "g3" | "g4";

export const GRID_SLOT_GEOMETRY: Record<
  Exclude<
    GridSlot,
    "wideStack" | "activitiesPreviewRail" | "activitiesPreviewPagination"
  >,
  Record<CheckedBreakpoint, GridRect>
> = {
  nav: {
    g1: { colStart: 1, colEnd: 2, rowStart: 1, rowEnd: 2 },
    g2: { colStart: 1, colEnd: 2, rowStart: 1, rowEnd: 2 },
    g3: { colStart: 1, colEnd: 2, rowStart: 1, rowEnd: 2 },
    g4: { colStart: 1, colEnd: 2, rowStart: 1, rowEnd: 2 },
  },
  hero: {
    g1: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 4 },
    g2: { colStart: 2, colEnd: 3, rowStart: 1, rowEnd: 3 },
    g3: { colStart: 2, colEnd: 4, rowStart: 1, rowEnd: 2 },
    g4: { colStart: 2, colEnd: 4, rowStart: 1, rowEnd: 2 },
  },
  bodyBelowHero: {
    g1: { colStart: 1, colEnd: 2, rowStart: 4, rowEnd: 5 },
    g2: { colStart: 1, colEnd: 3, rowStart: 3, rowEnd: 4 },
    g3: { colStart: 2, colEnd: 4, rowStart: 2, rowEnd: 3 },
    g4: { colStart: 2, colEnd: 4, rowStart: 2, rowEnd: 3 },
  },
  cardBelowHero: {
    g1: { colStart: 1, colEnd: 2, rowStart: 4, rowEnd: 5 },
    g2: { colStart: 2, colEnd: 3, rowStart: 3, rowEnd: 4 },
    g3: { colStart: 2, colEnd: 3, rowStart: 2, rowEnd: 3 },
    g4: { colStart: 2, colEnd: 3, rowStart: 2, rowEnd: 3 },
  },
  wideTop: {
    g1: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
    g2: { colStart: 2, colEnd: 3, rowStart: 1, rowEnd: 2 },
    g3: { colStart: 2, colEnd: 4, rowStart: 1, rowEnd: 2 },
    g4: { colStart: 2, colEnd: 4, rowStart: 1, rowEnd: 2 },
  },
  caseStudyBody: {
    g1: { colStart: 1, colEnd: 2, rowStart: 4, rowEnd: 5 },
    g2: { colStart: 2, colEnd: 3, rowStart: 3, rowEnd: 4 },
    g3: { colStart: 2, colEnd: 4, rowStart: 2, rowEnd: 3 },
    g4: { colStart: 2, colEnd: 4, rowStart: 2, rowEnd: 3 },
  },
  caseStudyGallery: {
    g1: { colStart: 1, colEnd: 2, rowStart: 5, rowEnd: 6 },
    g2: { colStart: 2, colEnd: 3, rowStart: 4, rowEnd: 5 },
    g3: { colStart: 2, colEnd: 4, rowStart: 3, rowEnd: 4 },
    g4: { colStart: 2, colEnd: 4, rowStart: 3, rowEnd: 4 },
  },
  caseStudyRail: {
    g1: { colStart: 1, colEnd: 2, rowStart: 6, rowEnd: 7 },
    g2: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
    g3: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
    g4: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
  },
  caseStudyRailNoGallery: {
    g1: { colStart: 1, colEnd: 2, rowStart: 5, rowEnd: 6 },
    g2: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
    g3: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
    g4: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
  },
  postRail: {
    g1: { colStart: 1, colEnd: 2, rowStart: 5, rowEnd: 6 },
    g2: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
    g3: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
    g4: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
  },
  // A listing's first item: a two-unit spread in the first full row at g2
  // (row 1 holds the nav and the archive's title plate or its next item),
  // beside the nav from g3.
  lead: {
    g1: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
    g2: { colStart: 1, colEnd: 3, rowStart: 2, rowEnd: 3 },
    g3: { colStart: 2, colEnd: 4, rowStart: 1, rowEnd: 2 },
    g4: { colStart: 2, colEnd: 4, rowStart: 1, rowEnd: 2 },
  },
  // Home's activities rail and its pagination, one row lower at g2 to clear
  // the lead spread.
  activitiesRailBelowLead: {
    g1: { colStart: 1, colEnd: 2, rowStart: 3, rowEnd: 4 },
    g2: { colStart: 1, colEnd: 2, rowStart: 3, rowEnd: 6 },
    g3: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
    g4: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 5 },
  },
  activitiesPaginationBelowLead: {
    g1: { colStart: 1, colEnd: 2, rowStart: 4, rowEnd: 5 },
    g2: { colStart: 1, colEnd: 2, rowStart: 6, rowEnd: 7 },
    g3: { colStart: 1, colEnd: 2, rowStart: 5, rowEnd: 6 },
    g4: { colStart: 1, colEnd: 2, rowStart: 5, rowEnd: 6 },
  },
  // A document page (the privacy and crawler policies): its title plate
  // beside the nav, its contents under the nav, its text beside them.
  docTitle: {
    g1: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
    g2: { colStart: 2, colEnd: 3, rowStart: 1, rowEnd: 2 },
    g3: { colStart: 2, colEnd: 4, rowStart: 1, rowEnd: 2 },
    g4: { colStart: 2, colEnd: 4, rowStart: 1, rowEnd: 2 },
  },
  docRail: {
    g1: { colStart: 1, colEnd: 2, rowStart: 3, rowEnd: 4 },
    g2: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
    g3: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
    g4: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
  },
  docBody: {
    g1: { colStart: 1, colEnd: 2, rowStart: 4, rowEnd: 5 },
    g2: { colStart: 2, colEnd: 3, rowStart: 2, rowEnd: 3 },
    g3: { colStart: 2, colEnd: 4, rowStart: 2, rowEnd: 3 },
    g4: { colStart: 2, colEnd: 4, rowStart: 2, rowEnd: 3 },
  },
  // A profile's bio or contact page: the page's title plate under the nav
  // and the text beside it (beneath it on a phone, where the person's hero
  // follows them: PROFILE_PAGE_HERO).
  profilePlate: {
    g1: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
    g2: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
    g3: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
    g4: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
  },
  profileBody: {
    g1: { colStart: 1, colEnd: 2, rowStart: 3, rowEnd: 4 },
    g2: { colStart: 1, colEnd: 3, rowStart: 3, rowEnd: 4 },
    g3: { colStart: 2, colEnd: 4, rowStart: 2, rowEnd: 3 },
    g4: { colStart: 2, colEnd: 4, rowStart: 2, rowEnd: 3 },
  },
  referenceFirstEntry: {
    g1: { colStart: 1, colEnd: 2, rowStart: 4, rowEnd: 5 },
    g2: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
    g3: { colStart: 1, colEnd: 2, rowStart: 2, rowEnd: 3 },
    g4: { colStart: 4, colEnd: 5, rowStart: 1, rowEnd: 2 },
  },
};

/**
 * The person's hero on their bio or contact page: as any hero from g2, and
 * on a phone after the page's title plate and text (grid.css), so the
 * page opens on its own title and opening lines.
 */
export const PROFILE_PAGE_HERO: Record<CheckedBreakpoint, GridRect> = {
  ...GRID_SLOT_GEOMETRY.hero,
  g1: { colStart: 1, colEnd: 2, rowStart: 4, rowEnd: 6 },
};

function rectanglesOverlap(a: GridRect, b: GridRect): boolean {
  return (
    a.colStart < b.colEnd &&
    b.colStart < a.colEnd &&
    a.rowStart < b.rowEnd &&
    b.rowStart < a.rowEnd
  );
}

export function findOverlappingSlots(
  items: readonly { name: string; rect: GridRect }[]
): [string, string][] {
  const overlaps: [string, string][] = [];
  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      if (rectanglesOverlap(items[i].rect, items[j].rect)) {
        overlaps.push([items[i].name, items[j].name]);
      }
    }
  }
  return overlaps;
}
