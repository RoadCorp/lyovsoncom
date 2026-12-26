import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { readThemeTokens, resolveColour } from "@/utilities/css-tokens";
import { contrastRatio } from "@/utilities/oklch";
import { CompactBar } from "./compact-bar";
import { GridCardNav } from "./index";
import { MenuMode } from "./menu-mode";
import { SearchInput } from "./search-input";
import { getNextTheme, resolveCurrentTheme } from "./theme-utils";

const state = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => state.pathname,
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({
    setTheme: vi.fn(),
    systemTheme: "light",
    theme: "system",
  }),
}));

const CARDS_CSS = readFileSync(
  path.resolve(
    import.meta.dirname,
    "../../../../app/(frontend)/_styles/cards.css"
  ),
  "utf8"
);
const GLOBALS_CSS = readFileSync(
  path.resolve(import.meta.dirname, "../../../../app/(frontend)/globals.css"),
  "utf8"
);

const BUTTON_TAG = /<button\b[^>]*>/gu;
const ARIA_LABEL = /aria-label="(?<label>[^"]+)"/u;
const ARIA_SHORTCUT = /aria-keyshortcuts="(?<keys>[^"]+)"/u;
const CURRENT_POSTS = /<a[^>]*aria-current="true"[^>]*href="\/posts"/u;
const CURRENT_JESS_BIO = /<a[^>]*aria-current="page"[^>]*href="\/jess\/bio"/u;
const SEAL_SIZE = /\.nav-theme-seal\s*\{[^}]*--seal-size:\s*(?<value>[^;]+);/su;
const SEAL_BLOCK = /\.nav-theme-seal\s*\{[^}]*\}/su;
const UNCLIPPED_NAV = /^\s*\.site-nav\s*\{[^}]*overflow:\s*visible;/msu;

function themeButtons(html: string) {
  return (html.match(BUTTON_TAG) ?? []).filter((tag) =>
    (tag.match(ARIA_LABEL)?.groups?.label ?? "").startsWith("Theme")
  );
}

describe("masthead theme seal", () => {
  it("renders a visible theme seal button in hero mode", () => {
    state.pathname = "/";
    const html = renderToStaticMarkup(<GridCardNav />);
    const buttons = themeButtons(html);
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toContain("nav-theme-seal");
    expect(buttons[0]).toContain("surface-plate");
    expect(buttons[0]?.match(ARIA_SHORTCUT)?.groups?.keys).toBe("T");
  });

  it("renders a theme seal button on the compact phone bar", () => {
    const html = renderToStaticMarkup(
      <CompactBar
        disabled={false}
        logoHref="/"
        mode="hero"
        onToggle={vi.fn()}
      />
    );
    const buttons = themeButtons(html);
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toContain("nav-theme-seal");
    expect(buttons[0]).toContain("surface-plate");
    expect(buttons[0]?.match(ARIA_SHORTCUT)?.groups?.keys).toBe("T");
    expect(html).toContain('id="nav-compact-trigger"');
  });

  it("does not duplicate any theme button inside MenuMode and fills the compact slot with an ornament", () => {
    const html = renderToStaticMarkup(
      <MenuMode
        openSearch={vi.fn()}
        pathname="/posts"
        routeContext={{ mode: "global", username: null }}
        setMenuMode={vi.fn()}
      />
    );
    expect(themeButtons(html)).toHaveLength(0);
    expect(html).toContain('id="nav-menu-close"');
    expect(html).toContain("ornament-gilt");
  });

  it("positions the corner seal on the card's corner arc rather than inset onto the tile", () => {
    const sealBlock = CARDS_CSS.match(SEAL_BLOCK)?.[0];
    expect(sealBlock).toBeDefined();
    expect(sealBlock).not.toContain("var(--grid-frame-padding)");
  });

  it("sizes the seal to a 44px target and leaves the nav card unclipped", () => {
    const size = CARDS_CSS.match(SEAL_SIZE)?.groups?.value.trim();
    expect(size).toBe("2.75rem");
    expect(CARDS_CSS).toMatch(UNCLIPPED_NAV);
  });

  it("holds contrast for the seal icon, rim and focus ring in both themes", () => {
    const themes = readThemeTokens(GLOBALS_CSS);
    for (const [themeName, tokens] of Object.entries(themes)) {
      const colour = (token: string): [number, number, number] => {
        const [l, a, b] = resolveColour(`var(${token})`, tokens);
        return [l, a, b];
      };
      expect(
        contrastRatio(colour("--plate-gilt"), colour("--plate")),
        `${themeName}: icon on plate`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(colour("--plate-ink"), colour("--plate")),
        `${themeName}: hover icon on plate`
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(colour("--plate-line"), colour("--background")),
        `${themeName}: rim on page`
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(colour("--ring"), colour("--background")),
        `${themeName}: focus ring on page cutout`
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(colour("--ring"), colour("--surface-1")),
        `${themeName}: focus ring on card`
      ).toBeGreaterThanOrEqual(3);
    }
  });

  it("follows system initially, then toggles strictly between light and dark", () => {
    expect(resolveCurrentTheme("system", "light")).toBe("light");
    expect(resolveCurrentTheme("system", "dark")).toBe("dark");
    expect(resolveCurrentTheme("light", "dark")).toBe("light");
    expect(resolveCurrentTheme("dark", "light")).toBe("dark");
    expect(getNextTheme("light")).toBe("dark");
    expect(getNextTheme("dark")).toBe("light");
  });

  it("styles the search submit control as a burgundy-and-gilt plate seal", () => {
    const html = renderToStaticMarkup(
      <SearchInput onSubmit={vi.fn()} setValue={vi.fn()} value="vercel" />
    );
    const submitButton = html.match(BUTTON_TAG)?.[0] ?? "";
    expect(submitButton).toContain("nav-search-submit");
    expect(submitButton).toContain("surface-plate");
    expect(submitButton).toContain('aria-label="Submit search"');
    expect(submitButton).not.toContain("bg-primary");
  });
});

describe("masthead plate", () => {
  it("introduces the site on Home and links the archives without the menu", () => {
    state.pathname = "/";
    const html = renderToStaticMarkup(<GridCardNav />);
    expect(html).toContain("nav-plate-intro");
    for (const href of ["/posts", "/activities", "/references", "/projects"]) {
      expect(html).toContain(`href="${href}"`);
    }
  });

  it("marks the current section and leads a person's pages to their own", () => {
    state.pathname = "/posts/page/2";
    const posts = renderToStaticMarkup(<GridCardNav />);
    expect(posts).not.toContain("nav-plate-intro");
    expect(posts).toMatch(CURRENT_POSTS);

    state.pathname = "/jess/bio";
    const jess = renderToStaticMarkup(<GridCardNav />);
    expect(jess).toContain('href="/jess/activities"');
    expect(jess).toMatch(CURRENT_JESS_BIO);
  });
});
