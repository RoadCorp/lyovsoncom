import type { ReactNode } from "react";
import { Suspense } from "react";
import { FirstLoadEntrance } from "@/components/first-load-entrance";
import { HistoryFade } from "@/components/history-fade";
import { MediaFailureWatch } from "@/components/Media/media-failure-watch";
import { SiteFooter } from "./site-footer";

/**
 * The page grid. The nav card is a grid item, so it can't be outside the grid
 * container; instead the container is a plain element, the nav comes first,
 * and page content sits in a `display: contents` <main> (no grid cell of its
 * own) that the skip link targets.
 */
export const Grid = ({
  children,
  nav,
}: {
  children: ReactNode;
  nav: ReactNode;
}) => {
  return (
    <>
      {/* The page plane and its paper grain */}
      <div className="site-backdrop pointer-events-none fixed inset-0 -z-10" />

      <div className="site-shell">
        <div className="site-grid">
          {nav}
          <main className="contents">
            <Suspense fallback={null}>
              <HistoryFade />
            </Suspense>
            <FirstLoadEntrance />
            <MediaFailureWatch />
            <span className="sr-only" id="main-content" tabIndex={-1} />
            {children}
          </main>
        </div>
        <SiteFooter />
      </div>
    </>
  );
};

export { GridCard } from "./card";
export {
  ACTIVITIES_PREVIEW_PAGINATION_CLASS_NAME,
  GridCardActivitiesPreview,
  GridCardActivityFull,
  GridCardActivityLedger,
  GridCardActivityReview,
  HOME_ACTIVITIES_PREVIEW_PAGINATION_CLASS_NAME,
  HOME_ACTIVITIES_PREVIEW_RAIL_CLASS_NAME,
  LYOVSON_ACTIVITIES_PREVIEW_RAIL_CLASS_NAME,
} from "./card/activity";
export { GridCardArchiveTitle } from "./card/archive-title";
export { GridCardEmptyState, GridCardNotFound } from "./card/empty-state";
export {
  GridCardHero,
  GridCardHeroReference,
  HeroStage,
} from "./card/hero";
export { GridCardNav } from "./card/nav";
export { GridCardPostFull, GridCardPostLedger } from "./card/post";
export { GridCardProjectHero } from "./card/project";
export { GridCardReferences } from "./card/references";
export { GridCardRelatedPosts } from "./card/related";
export { GridCardSection } from "./card/section";
export {
  GridCardTableOfContents,
  TableOfContentsDisclosure,
} from "./card/table-of-contents";
export { GridCardUser } from "./card/user";
export { GridCardUserSocial } from "./card/user-social";
export {
  GRID_CARD_ROWS,
  GRID_HERO_PANELS,
  GRID_SLOTS,
  getPostRailItemClass,
} from "./layout";
export { SkeletonCard, SkeletonGrid } from "./skeleton";
