import type { LucideIcon } from "lucide-react";
import {
  BookOpenText,
  BriefcaseBusiness,
  Compass,
  FileText,
  Mail,
  Radio,
  Search,
  Tags,
  UserRound,
  X,
} from "lucide-react";
import { ViewTransition } from "react";
import { EternityKnot } from "@/components/ornaments";
import { useCharacterShortcutsDisabled } from "@/utilities/keyboard-shortcuts";
import {
  aboutRoute,
  activitiesRoute,
  contactRoute,
  lyovsonActivitiesRoute,
  lyovsonBioRoute,
  lyovsonContactRoute,
  lyovsonPortfolioRoute,
  lyovsonPostsRoute,
  nowRoute,
  postsRoute,
  projectsRoute,
  topicsRoute,
} from "@/utilities/routes";
import { GridCardSection } from "../section";
import { GridCardNavItem } from "./grid-card-nav-item";
import type { ManualMenuMode, NavRouteContext } from "./types";

interface MenuLink {
  href: string;
  icon: LucideIcon;
  label: string;
}

/** "page" on the tile's own page, "true" anywhere inside its section. */
function currentFor(href: string, pathname: string) {
  if (pathname === href) {
    return "page";
  }
  return href !== "/" && pathname.startsWith(`${href}/`) ? "true" : undefined;
}

function getMenuLinks(routeContext: NavRouteContext): MenuLink[] {
  if (routeContext.mode === "person" && routeContext.username) {
    return [
      {
        href: lyovsonBioRoute(routeContext.username),
        icon: UserRound,
        label: "Bio",
      },
      {
        href: lyovsonPortfolioRoute(routeContext.username),
        icon: BriefcaseBusiness,
        label: "Portfolio",
      },
      {
        href: lyovsonContactRoute(routeContext.username),
        icon: Mail,
        label: "Contact",
      },
    ];
  }

  return [
    {
      href: projectsRoute(),
      icon: BriefcaseBusiness,
      label: "Projects",
    },
    {
      href: topicsRoute(),
      icon: Tags,
      label: "Topics",
    },
    {
      href: aboutRoute(),
      icon: BookOpenText,
      label: "About",
    },
  ];
}

/**
 * The tile grid: the archives and pages, then Search, Close and Contact (the
 * site's own, or the person's ornament where their contact sits above).
 * Close takes the bottom-centre tile, where Menu opened it, so a misclick is
 * undone where it was made; on the compact phone nav the bar's toggle
 * closes instead, and that slot holds the eternity knot ornament while the
 * bar's gilt seal owns the theme switch. The corner seal lives on the nav
 * card (index.tsx).
 */
export const MenuMode = ({
  openSearch,
  pathname,
  routeContext,
  setMenuMode,
}: {
  openSearch: () => void;
  pathname: string;
  routeContext: NavRouteContext;
  setMenuMode: (menuMode: ManualMenuMode) => void;
}) => {
  const username = routeContext.username;
  const shortcutsDisabled = useCharacterShortcutsDisabled();
  const archiveLinks: MenuLink[] = [
    {
      href: username ? lyovsonPostsRoute(username) : postsRoute(),
      icon: FileText,
      label: "Posts",
    },
    {
      href: username ? lyovsonActivitiesRoute(username) : activitiesRoute(),
      icon: Radio,
      label: "Activities",
    },
  ];
  const menuLinks = getMenuLinks(routeContext);
  const archiveClasses = [
    "surface-nav-tile col-start-1 col-end-2 row-start-1 row-end-2",
    "surface-nav-tile col-start-2 col-end-3 row-start-1 row-end-2",
  ] as const;
  const menuClasses = [
    "surface-nav-tile col-start-1 col-end-2 row-start-2 row-end-3",
    "surface-nav-tile col-start-2 col-end-3 row-start-2 row-end-3",
    "surface-nav-tile col-start-3 col-end-4 row-start-2 row-end-3",
  ] as const;

  return (
    <>
      {archiveLinks.map((link, index) => (
        <GridCardNavItem
          className={archiveClasses[index]}
          current={currentFor(link.href, pathname)}
          href={link.href}
          id={index === 0 ? "nav-first-link" : undefined}
          key={link.href}
          variant="link"
        >
          <link.icon aria-hidden="true" className="h-7 w-7" />
          <span>{link.label}</span>
        </GridCardNavItem>
      ))}
      {routeContext.mode === "global" ? (
        <GridCardNavItem
          className="surface-nav-tile col-start-3 col-end-4 row-start-1 row-end-2"
          current={currentFor(nowRoute(), pathname)}
          href={nowRoute()}
          variant="link"
        >
          <Compass aria-hidden="true" className="h-7 w-7" />
          <span>Now</span>
        </GridCardNavItem>
      ) : (
        <GridCardSection
          aria-hidden="true"
          className="surface-nav-tile relative col-start-3 col-end-4 row-start-1 row-end-2 flex items-center justify-center"
        >
          <EternityKnot className="ornament-gilt" />
        </GridCardSection>
      )}
      {menuLinks.map((link, index) => (
        <GridCardNavItem
          className={menuClasses[index]}
          current={currentFor(link.href, pathname)}
          href={link.href}
          key={link.href}
          variant="link"
        >
          <link.icon aria-hidden="true" className="h-7 w-7" />
          <span>{link.label}</span>
        </GridCardNavItem>
      ))}
      <GridCardNavItem
        className="surface-nav-tile col-start-1 col-end-2 row-start-3 row-end-4"
        id="nav-search-trigger"
        onClick={openSearch}
        shortcut={shortcutsDisabled ? undefined : "/"}
        variant="button"
      >
        <ViewTransition
          default="none"
          name="nav-search-icon"
          share="vt-control"
        >
          <span className="inline-flex">
            <Search aria-hidden="true" className="h-7 w-7" />
          </span>
        </ViewTransition>
        <span>Search</span>
      </GridCardNavItem>
      {/* Shares its name with search's Close tile, so opening search from
          the menu carries Close across instead of cutting. */}
      <ViewTransition
        default="none"
        name="nav-close-control"
        share="vt-control"
      >
        <GridCardNavItem
          aria-keyshortcuts={shortcutsDisabled ? "Escape" : "M Escape"}
          aria-label="Close menu"
          className="surface-nav-tile max-g2:[.site-nav--compact_&]:hidden col-start-2 col-end-3 row-start-3 row-end-4"
          id="nav-menu-close"
          onClick={() => setMenuMode("hero")}
          shortcut={shortcutsDisabled ? undefined : "M"}
          variant="button"
        >
          <X aria-hidden="true" className="h-7 w-7" />
          <span>Close</span>
        </GridCardNavItem>
      </ViewTransition>
      <div
        aria-hidden="true"
        className="max-g2:[.site-nav--compact_&]:flex col-start-2 col-end-3 row-start-3 row-end-4 hidden items-center justify-center"
      >
        <EternityKnot className="ornament-gilt opacity-70" />
      </div>
      {routeContext.mode === "global" ? (
        <GridCardNavItem
          className="surface-nav-tile col-start-3 col-end-4 row-start-3 row-end-4"
          current={currentFor(contactRoute(), pathname)}
          href={contactRoute()}
          variant="link"
        >
          <Mail aria-hidden="true" className="h-7 w-7" />
          <span>Contact</span>
        </GridCardNavItem>
      ) : (
        <GridCardSection
          aria-hidden="true"
          className="surface-nav-tile relative col-start-3 col-end-4 row-start-3 row-end-4 flex items-center justify-center"
        >
          <EternityKnot className="ornament-gilt" />
        </GridCardSection>
      )}
    </>
  );
};
