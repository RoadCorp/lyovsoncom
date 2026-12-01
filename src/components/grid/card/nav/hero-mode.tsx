import { Atom, Flower, House, LucideMenu } from "lucide-react";
import type { ReactNode } from "react";
import { homeRoute, lyovsonRoute } from "@/utilities/routes";
import { GridCardNavItem } from "./grid-card-nav-item";
import { SiteTitleSection } from "./site-title-section";
import type { ManualMenuMode, NavRouteContext } from "./types";

interface NavHeroLink {
  href: string;
  icon: ReactNode;
  label: string;
}

function HeroModeLink({
  className,
  link,
}: {
  className: string;
  link: NavHeroLink;
}) {
  return (
    <GridCardNavItem className={className} href={link.href} variant="link">
      {link.icon}
      <span>{link.label}</span>
    </GridCardNavItem>
  );
}

function getHeroLinks(routeContext: NavRouteContext): {
  left: NavHeroLink;
  right: NavHeroLink;
} {
  if (routeContext.mode !== "person" || !routeContext.username) {
    return {
      left: {
        href: lyovsonRoute("rafa"),
        icon: <Atom aria-hidden="true" className="h-7 w-7" />,
        label: "Rafa",
      },
      right: {
        href: lyovsonRoute("jess"),
        icon: <Flower aria-hidden="true" className="h-7 w-7" />,
        label: "Jess",
      },
    };
  }

  if (routeContext.username === "rafa") {
    return {
      left: {
        href: homeRoute(),
        icon: <House aria-hidden="true" className="h-7 w-7" />,
        label: "Home",
      },
      right: {
        href: lyovsonRoute("jess"),
        icon: <Flower aria-hidden="true" className="h-7 w-7" />,
        label: "Jess",
      },
    };
  }

  return {
    left: {
      href: lyovsonRoute("rafa"),
      icon: <Atom aria-hidden="true" className="h-7 w-7" />,
      label: "Rafa",
    },
    right: {
      href: homeRoute(),
      icon: <House aria-hidden="true" className="h-7 w-7" />,
      label: "Home",
    },
  };
}

/**
 * HeroMode's links for the compact nav (an inner page below g2), where the
 * bar's toggle opens the tile grid straight from HeroMode: one row of the
 * same tiles above the grid, so home and both people stay a tap away.
 */
export const CompactHeroLinks = ({
  routeContext,
}: {
  routeContext: NavRouteContext;
}) => {
  const { left, right } = getHeroLinks(routeContext);

  return (
    <div className="site-nav-people">
      <GridCardNavItem
        className="surface-nav-tile"
        href={left.href}
        id="nav-compact-first-link"
        variant="link"
      >
        {left.icon}
        <span>{left.label}</span>
      </GridCardNavItem>
      <HeroModeLink className="surface-nav-tile" link={right} />
    </div>
  );
};

export const HeroMode = ({
  disabled = false,
  logoHref,
  routeContext,
  setMenuMode,
}: {
  disabled?: boolean;
  logoHref: string;
  routeContext: NavRouteContext;
  setMenuMode: (menuMode: ManualMenuMode) => void;
}) => {
  const links = getHeroLinks(routeContext);

  return (
    <>
      <SiteTitleSection href={logoHref} />

      <HeroModeLink
        className="surface-nav-tile col-start-1 col-end-2 row-start-3 row-end-4"
        link={links.left}
      />
      <GridCardNavItem
        aria-expanded={false}
        className="surface-nav-tile col-start-2 col-end-3 row-start-3 row-end-4"
        disabled={disabled}
        id="nav-menu-trigger"
        onClick={() => {
          setMenuMode("menu");
        }}
        variant="button"
      >
        <LucideMenu aria-hidden="true" className="h-7 w-7" />
        <span>Menu</span>
      </GridCardNavItem>
      <HeroModeLink
        className="surface-nav-tile col-start-3 col-end-4 row-start-3 row-end-4"
        link={links.right}
      />
    </>
  );
};
