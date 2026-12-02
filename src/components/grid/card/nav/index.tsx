"use client";

import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import {
  addTransitionType,
  Suspense,
  startTransition,
  useEffect,
  useRef,
  useState,
  useTransition,
  ViewTransition,
} from "react";
import { GridCard } from "@/components/grid/card";
import { cn } from "@/lib/utils";
import { markPendingSearchFocus } from "@/search/archive-search-form";
import { areCharacterShortcutsDisabled } from "@/utilities/keyboard-shortcuts";
import {
  homeRoute,
  lyovsonRoute,
  PRIMARY_LYOVSONS,
  searchHref,
  transitionTypes,
} from "@/utilities/routes";
import { revealTheme } from "@/utilities/theme-reveal";
import { CompactBar } from "./compact-bar";
import { CompactHeroLinks, HeroMode } from "./hero-mode";
import { MenuMode } from "./menu-mode";
import { SearchMode } from "./search-mode";
import { ThemeSwitcher } from "./theme-switcher";
import { getNextTheme, resolveCurrentTheme } from "./theme-utils";
import type { ManualMenuMode, MenuModeType, NavRouteContext } from "./types";
import { NAV_PANEL_ID } from "./types";

const PRIMARY_LYOVSON_SET = new Set<string>(PRIMARY_LYOVSONS);

function getNavRouteContext(pathname: string): NavRouteContext {
  const firstSegment = pathname.split("/").find(Boolean)?.toLowerCase();

  if (!(firstSegment && PRIMARY_LYOVSON_SET.has(firstSegment))) {
    return {
      mode: "global",
      username: null,
    };
  }

  return {
    mode: "person",
    username: firstSegment,
  };
}

function getBaseRoute(routeContext: NavRouteContext) {
  if (routeContext.mode === "person" && routeContext.username) {
    return lyovsonRoute(routeContext.username);
  }

  return homeRoute();
}

const NAV_SHELL_SCROLL = false;

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName.toLowerCase();
  if (tagName === "input" || tagName === "textarea" || tagName === "select") {
    return true;
  }
  if (target.isContentEditable) {
    return true;
  }
  return Boolean(target.closest('[contenteditable="true"], [role="textbox"]'));
}

interface ShortcutHandlers {
  dismissFromShortcut: () => void;
  openSearchFromShortcut: () => void;
  renderMode: MenuModeType;
  setTheme: (theme: string) => void;
  systemTheme: string | undefined;
  theme: string | undefined;
  toggleMenuFromShortcut: () => void;
}

function cycleThemeFromShortcut(state: ShortcutHandlers) {
  const current = resolveCurrentTheme(state.theme, state.systemTheme);
  const next = getNextTheme(current);
  const visibleSeal = [
    ...document.querySelectorAll<HTMLElement>(".nav-theme-seal"),
  ].find((element) => element.checkVisibility?.());
  const origin =
    visibleSeal ??
    document.querySelector<HTMLElement>('nav[aria-label="Main navigation"]') ??
    document.documentElement;
  revealTheme({
    apply: () => state.setTheme(next),
    origin,
    resolvedNext: next,
  });
}

function dispatchGlobalNavShortcut(
  event: KeyboardEvent,
  state: ShortcutHandlers
) {
  if (event.defaultPrevented || event.isComposing) {
    return;
  }

  if (
    event.key === "Escape" &&
    (state.renderMode === "search" || state.renderMode === "menu")
  ) {
    event.preventDefault();
    state.dismissFromShortcut();
    return;
  }

  const key = event.key.toLowerCase();
  const hasCommandModifier = event.metaKey || event.ctrlKey;

  if (hasCommandModifier && !event.altKey && key === "k") {
    event.preventDefault();
    state.openSearchFromShortcut();
    return;
  }

  if (
    hasCommandModifier ||
    event.altKey ||
    event.shiftKey ||
    isEditableElement(event.target) ||
    areCharacterShortcutsDisabled()
  ) {
    return;
  }

  if (key === "/") {
    event.preventDefault();
    state.openSearchFromShortcut();
    return;
  }

  if (key === "m" && state.renderMode !== "search") {
    event.preventDefault();
    state.toggleMenuFromShortcut();
    return;
  }

  if (key === "t" && state.renderMode !== "search") {
    event.preventDefault();
    cycleThemeFromShortcut(state);
  }
}

function resolveExternalCaller(
  caller: HTMLElement | null | undefined
): HTMLElement | null {
  if (!caller?.isConnected || caller === document.body) {
    return null;
  }
  return caller.closest(".site-nav") ? null : caller;
}

/** Focuses the first of these that is rendered (the compact bar hides some). */
function focusFirstVisible(selectors: string[]) {
  for (const selector of selectors) {
    const element = document.querySelector<HTMLElement>(selector);
    if (element?.checkVisibility()) {
      element.focus();
      return true;
    }
  }
  return false;
}

/**
 * Re-checks focus one frame after a mode swap so React <ViewTransition> or an
 * unmounting trigger button cannot drop focus back onto document.body.
 */
function scheduleFocus(selectors: string[]) {
  let inner = 0;
  const outer = requestAnimationFrame(() => {
    focusFirstVisible(selectors);
    inner = requestAnimationFrame(() => {
      if (!document.activeElement || document.activeElement === document.body) {
        focusFirstVisible(selectors);
      }
    });
  });
  return () => {
    cancelAnimationFrame(outer);
    cancelAnimationFrame(inner);
  };
}

/**
 * The prerendered shell knows the pathname unless the route has a param
 * unknown at build time; then the outer fallback assumes an inner page,
 * which most are, so the compact bar doesn't jump on phones.
 */
export const GridCardNav = ({ className }: { className?: string }) => (
  <Suspense
    fallback={
      <Navigation
        activeQuery=""
        className={className}
        compact={true}
        interactive={false}
        pathname="/"
      />
    }
  >
    <PathnameNavigation className={className} />
  </Suspense>
);

function PathnameNavigation({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <Suspense
      fallback={
        <Navigation
          activeQuery=""
          className={className}
          interactive={false}
          pathname={pathname}
        />
      }
    >
      <RouteNavigation className={className} />
    </Suspense>
  );
}

function RouteNavigation({ className }: { className?: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (
    <Navigation
      activeQuery={searchParams.get("q")?.trim() || ""}
      className={className}
      pathname={pathname}
    />
  );
}

function Navigation({
  className,
  pathname,
  compact = pathname !== homeRoute(),
  activeQuery,
  interactive = true,
}: {
  className?: string;
  /** An inner page: below g2 the nav folds to a bar (grid.css). */
  compact?: boolean;
  pathname: string;
  activeQuery: string;
  interactive?: boolean;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
  }, []);
  const router = useRouter();
  const { theme, setTheme, systemTheme } = useTheme();
  const routeContext = getNavRouteContext(pathname);
  const baseRoute = getBaseRoute(routeContext);
  const isSearchRoute =
    pathname === "/search" ||
    (routeContext.mode === "person" &&
      routeContext.username !== null &&
      pathname === `/${routeContext.username}/search`);
  const [navigationMode, setNavigationMode] = useState<{
    pathname: string;
    mode: MenuModeType;
  }>({ pathname, mode: "hero" });
  const queryKey = `${pathname}?${activeQuery}`;
  const [searchInput, setSearchInput] = useState({
    queryKey,
    value: activeQuery,
  });
  // Reset only when the URL changes, including revisiting an earlier query.
  // A render-time adjustment avoids an extra effect commit during the animation.
  if (searchInput.queryKey !== queryKey) {
    setSearchInput({ queryKey, value: activeQuery });
  }
  const query =
    searchInput.queryKey === queryKey ? searchInput.value : activeQuery;
  const setQuery = (value: string) => setSearchInput({ queryKey, value });
  const [isSubmitting, startSearchTransition] = useTransition();
  const restoreSearchFocusRef = useRef(false);
  const restoreMenuFocusRef = useRef(false);
  const focusSearchInputRef = useRef(false);
  const pendingScrollRestoreRef = useRef<{
    caller: HTMLElement | null;
    y: number | null;
  } | null>(null);
  const shortcutReturnRef = useRef<{
    caller: HTMLElement | null;
    returnMode: ManualMenuMode;
    savedScrollY: number;
    scrolledToNav: boolean;
  } | null>(null);
  const localMode =
    navigationMode.pathname === pathname ? navigationMode.mode : "hero";
  // On /search the page card owns the persistent search form, so keep the
  // masthead in its normal hero mode instead of duplicating a second box.
  const renderMode = localMode;

  useEffect(() => {
    if (pendingScrollRestoreRef.current !== null && renderMode !== "menu") {
      const { caller, y } = pendingScrollRestoreRef.current;
      pendingScrollRestoreRef.current = null;
      const restore = () => {
        if (y !== null) {
          window.scrollTo({ top: y, behavior: "instant" });
        }
        if (caller?.isConnected && caller !== document.body) {
          caller.focus({ preventScroll: true });
        }
      };
      restore();
      const frame = requestAnimationFrame(restore);
      return () => cancelAnimationFrame(frame);
    }

    if (renderMode === "search") {
      if (focusSearchInputRef.current) {
        focusSearchInputRef.current = false;
        return scheduleFocus(["#nav-search"]);
      }
      return;
    }

    if (restoreSearchFocusRef.current) {
      restoreSearchFocusRef.current = false;
      return scheduleFocus([
        "#nav-search-trigger",
        "#nav-menu-trigger",
        "#nav-compact-trigger",
      ]);
    }

    if (restoreMenuFocusRef.current) {
      restoreMenuFocusRef.current = false;
      const selectors =
        renderMode === "menu"
          ? ["#nav-compact-first-link", "#nav-first-link"]
          : ["#nav-menu-trigger", "#nav-compact-trigger"];
      return scheduleFocus(selectors);
    }
  }, [renderMode]);

  const changeMenuMode = (mode: ManualMenuMode) => {
    restoreMenuFocusRef.current = true;
    startTransition(() => {
      addTransitionType(transitionTypes.navMode);
      setNavigationMode({ pathname, mode });
    });
  };

  // Closing the search via its Close button leaves the results where they
  // are; the masthead leads home.
  const closeSearch = () => {
    const saved = shortcutReturnRef.current;
    shortcutReturnRef.current = null;
    restoreSearchFocusRef.current = !saved?.scrolledToNav;
    const nextMode: ManualMenuMode = saved?.returnMode ?? "menu";
    if (saved?.scrolledToNav) {
      pendingScrollRestoreRef.current = {
        caller: saved.caller,
        y: saved.savedScrollY,
      };
    }
    startTransition(() => {
      addTransitionType(transitionTypes.navMode);
      setNavigationMode({ pathname, mode: nextMode });
      setQuery("");
    });
  };

  const openSearch = () => {
    if (isSearchRoute) {
      const heroInput = document.querySelector<HTMLInputElement>(
        "#archive-search-input"
      );
      if (heroInput) {
        shortcutReturnRef.current = null;
        restoreMenuFocusRef.current = false;
        restoreSearchFocusRef.current = false;
        startTransition(() => {
          addTransitionType(transitionTypes.navMode);
          setNavigationMode({ pathname, mode: "hero" });
        });
        requestAnimationFrame(() => {
          heroInput.focus();
          heroInput.select();
          heroInput.scrollIntoView({ behavior: "instant", block: "center" });
        });
        return;
      }
    }
    focusSearchInputRef.current = true;
    startTransition(() => {
      addTransitionType(transitionTypes.navMode);
      if (!isSearchRoute) {
        setQuery("");
      }
      setNavigationMode({ pathname, mode: "search" });
    });
  };

  const openSearchFromShortcut = () => {
    if (isSearchRoute) {
      const heroInput = document.querySelector<HTMLInputElement>(
        "#archive-search-input"
      );
      if (heroInput) {
        shortcutReturnRef.current = null;
        restoreMenuFocusRef.current = false;
        restoreSearchFocusRef.current = false;
        if (renderMode !== "hero") {
          setNavigationMode({ pathname, mode: "hero" });
        }
        heroInput.focus();
        heroInput.select();
        heroInput.scrollIntoView({ behavior: "instant", block: "center" });
        return;
      }
    }
    const returnMode: ManualMenuMode = renderMode === "menu" ? "menu" : "hero";
    const scrolledToNav = window.scrollY > 120;
    const caller =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (caller && caller !== document.body) {
      caller.blur();
    }
    shortcutReturnRef.current = {
      caller,
      returnMode,
      savedScrollY: window.scrollY,
      scrolledToNav,
    };
    if (scrolledToNav) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    focusSearchInputRef.current = true;
    if (!isSearchRoute) {
      setQuery("");
    }
    setNavigationMode({ pathname, mode: "search" });
  };

  const dismissFromShortcut = () => {
    const saved = shortcutReturnRef.current;
    shortcutReturnRef.current = null;
    const nextMode: ManualMenuMode =
      renderMode === "search" ? (saved?.returnMode ?? "menu") : "hero";
    const externalCaller = resolveExternalCaller(saved?.caller);

    if (saved?.scrolledToNav || externalCaller) {
      restoreMenuFocusRef.current = false;
      restoreSearchFocusRef.current = false;
      pendingScrollRestoreRef.current = {
        caller: externalCaller ?? saved?.caller ?? null,
        y: saved?.scrolledToNav ? saved.savedScrollY : null,
      };
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setNavigationMode({ pathname, mode: nextMode });
      if (renderMode === "search") {
        setQuery("");
      }
      return;
    }

    if (renderMode === "search") {
      restoreSearchFocusRef.current = true;
      setNavigationMode({ pathname, mode: nextMode });
      setQuery("");
      return;
    }

    restoreMenuFocusRef.current = true;
    setNavigationMode({ pathname, mode: "hero" });
  };

  const toggleMenuFromShortcut = () => {
    if (renderMode === "menu") {
      dismissFromShortcut();
      return;
    }
    const scrolledToNav = window.scrollY > 120;
    const caller =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (caller && caller !== document.body) {
      caller.blur();
    }
    shortcutReturnRef.current = {
      caller,
      returnMode: "hero",
      savedScrollY: window.scrollY,
      scrolledToNav,
    };
    if (scrolledToNav) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    restoreMenuFocusRef.current = true;
    setNavigationMode({ pathname, mode: "menu" });
  };

  const shortcutStateRef = useRef({
    dismissFromShortcut,
    openSearchFromShortcut,
    renderMode,
    setTheme,
    systemTheme,
    theme,
    toggleMenuFromShortcut,
  });
  shortcutStateRef.current = {
    dismissFromShortcut,
    openSearchFromShortcut,
    renderMode,
    setTheme,
    systemTheme,
    theme,
    toggleMenuFromShortcut,
  };

  useEffect(() => {
    if (!(interactive && ready)) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      dispatchGlobalNavShortcut(event, shortcutStateRef.current);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [interactive, ready]);

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      if (isSearchRoute) {
        startSearchTransition(() => {
          router.push(baseRoute as Route, {
            scroll: NAV_SHELL_SCROLL,
          });
        });
      }

      return;
    }

    markPendingSearchFocus(trimmedQuery);
    const href = searchHref(trimmedQuery, {
      scopeUsername: routeContext.username,
    });

    startSearchTransition(() => {
      router.push(href as Route, {
        scroll: NAV_SHELL_SCROLL,
        transitionTypes: [transitionTypes.searchSubmit],
      });
    });
  };

  return (
    <ViewTransition
      default="none"
      name="site-navigation"
      update={{
        default: "vt-anchor",
        [transitionTypes.navMode]: "vt-nav",
        [transitionTypes.section]: "vt-nav",
      }}
    >
      <GridCard
        aria-label="Main navigation"
        as="nav"
        className={cn("site-nav", compact && "site-nav--compact", className)}
        data-mode={renderMode}
        data-open={renderMode === "hero" ? undefined : ""}
        onKeyDownCapture={(event) => {
          if (
            event.key === "Escape" &&
            (renderMode === "search" || renderMode === "menu")
          ) {
            event.preventDefault();
            dismissFromShortcut();
          }
        }}
        slot="nav"
      >
        {compact ? (
          <CompactBar
            disabled={!(interactive && ready)}
            logoHref={baseRoute}
            mode={renderMode}
            onToggle={() => {
              if (renderMode === "search") {
                closeSearch();
              } else {
                changeMenuMode(renderMode === "hero" ? "menu" : "hero");
              }
            }}
          />
        ) : null}
        <div className="site-nav-drawer" id={NAV_PANEL_ID}>
          {compact && renderMode === "menu" ? (
            <CompactHeroLinks routeContext={routeContext} />
          ) : null}
          <div className="site-nav-panel">
            {
              {
                hero: (
                  <HeroMode
                    disabled={!(interactive && ready)}
                    logoHref={baseRoute}
                    routeContext={routeContext}
                    setMenuMode={changeMenuMode}
                  />
                ),
                menu: (
                  <MenuMode
                    openSearch={openSearch}
                    pathname={pathname}
                    routeContext={routeContext}
                    setMenuMode={changeMenuMode}
                  />
                ),
                search: (
                  <SearchMode
                    isPending={isSubmitting}
                    logoHref={baseRoute}
                    onClose={closeSearch}
                    onSubmit={handleSearchSubmit}
                    query={query}
                    setQuery={setQuery}
                  />
                ),
              }[renderMode]
            }
          </div>
        </div>
        <ThemeSwitcher />
      </GridCard>
    </ViewTransition>
  );
}
