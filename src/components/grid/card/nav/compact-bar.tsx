import { LucideMenu, X } from "lucide-react";
import { AppLink } from "@/components/app-link";
import { CrestMark } from "@/components/Logo/crest-mark";
import { transitionTypes } from "@/utilities/routes";
import { ThemeSwitcher } from "./theme-switcher";
import type { MenuModeType } from "./types";
import { NAV_PANEL_ID } from "./types";

/** What the toggle does next, in each of the nav's modes. Closed, its
    visible word is its name. */
const TOGGLE = {
  hero: { label: undefined, text: "Menu" },
  menu: { label: "Close menu", text: "Close" },
  search: { label: "Close search", text: "Close" },
} as const satisfies Record<
  MenuModeType,
  { label: string | undefined; text: string }
>;

/**
 * The nav on an inner page below g2: the crest and title, the theme seal,
 * and a toggle that opens HeroMode's links and the full tile grid beneath,
 * or closes the menu or search it holds open. Hidden from g2 (grid.css).
 */
export const CompactBar = ({
  disabled,
  logoHref,
  mode,
  onToggle,
}: {
  disabled: boolean;
  logoHref: string;
  mode: MenuModeType;
  onToggle: () => void;
}) => (
  <div className="site-nav-bar">
    <AppLink
      className="site-nav-bar-home surface-panel surface-nav-stage surface-plate ui-crest-link"
      href={logoHref}
      pendingHintClassName="absolute top-1 left-1/2 -translate-x-1/2"
      prefetch={null}
      scroll={false}
      showPendingHint={true}
      transitionTypes={[transitionTypes.section]}
    >
      {/* The small-size cut: the full crest raster blurs at this size. */}
      <CrestMark className="nav-crest text-foreground h-11 w-auto" />
      <span className="site-nav-bar-title tone-heading min-w-0 truncate font-serif font-semibold">
        Lyóvson.com
      </span>
    </AppLink>
    <ThemeSwitcher className="site-nav-bar-theme" variant="seal" />
    <button
      aria-controls={NAV_PANEL_ID}
      aria-expanded={mode !== "hero"}
      aria-label={TOGGLE[mode].label}
      className="site-nav-bar-toggle surface-panel surface-nav-tile ui-interactive tone-heading"
      disabled={disabled}
      id="nav-compact-trigger"
      onClick={onToggle}
      type="button"
    >
      <span className="nav-tile-content">
        {mode === "hero" ? (
          <LucideMenu aria-hidden="true" className="h-6 w-6" />
        ) : (
          <X aria-hidden="true" className="h-6 w-6" />
        )}
        <span className="text-xs">{TOGGLE[mode].text}</span>
      </span>
    </button>
  </div>
);
