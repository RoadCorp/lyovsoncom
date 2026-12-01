import { LucideMenu, X } from "lucide-react";
import { AppLink } from "@/components/app-link";
import { CrestMark } from "@/components/Logo/crest-mark";
import { transitionTypes } from "@/utilities/routes";
import { NAV_PANEL_ID } from "./types";

/**
 * The nav on an inner page below g2: the crest and title, and a toggle that
 * opens HeroMode's links and the full tile grid beneath. Hidden from g2
 * (grid.css).
 */
export const CompactBar = ({
  disabled,
  logoHref,
  onToggle,
  open,
}: {
  disabled: boolean;
  logoHref: string;
  onToggle: () => void;
  open: boolean;
}) => (
  <div className="site-nav-bar">
    <AppLink
      className="site-nav-bar-home surface-panel surface-nav-stage ui-crest-link"
      href={logoHref}
      pendingHintClassName="absolute top-1 left-1/2 -translate-x-1/2"
      prefetch={null}
      scroll={false}
      showPendingHint={true}
      transitionTypes={[transitionTypes.section]}
    >
      {/* The small-size cut: the full crest raster blurs at this size. */}
      <CrestMark className="nav-crest text-foreground h-11 w-auto" />
      <span className="tone-heading font-serif text-lg font-semibold">
        Lyóvson.com
      </span>
    </AppLink>
    <button
      aria-controls={NAV_PANEL_ID}
      aria-expanded={open}
      aria-label={open ? "Close menu" : undefined}
      className="site-nav-bar-toggle surface-panel surface-nav-tile ui-interactive tone-heading"
      disabled={disabled}
      id="nav-compact-trigger"
      onClick={onToggle}
      type="button"
    >
      <span className="nav-tile-content">
        {open ? (
          <X aria-hidden="true" className="h-6 w-6" />
        ) : (
          <LucideMenu aria-hidden="true" className="h-6 w-6" />
        )}
        <span className="text-xs">{open ? "Close" : "Menu"}</span>
      </span>
    </button>
  </div>
);
