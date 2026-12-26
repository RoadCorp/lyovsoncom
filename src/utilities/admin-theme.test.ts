import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test as it } from "vitest";
import type { Colour, TokenMap } from "./css-tokens";
import { readThemeTokens, resolveColour } from "./css-tokens";
import { contrastRatio, parseOklch } from "./oklch";

const COMMENT = /\/\*[\s\S]*?\*\//gu;
const WHITESPACE = /\s+/gu;
const DECLARATION = /^\s*(?<name>--[\w-]+)\s*:\s*(?<value>[\s\S]+?)\s*$/u;
const OKLCH_ALPHA = /\/\s*(?<alpha>[\d.]+)\s*\)$/u;

function readBlockTokens(css: string, selector: string): Map<string, string> {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  const start = new RegExp(`^${escaped}\\s*\\{`, "mu").exec(css);
  if (!start) {
    throw new Error(`No top-level ${selector} block`);
  }
  let depth = 0;
  let body = "";
  for (
    let index = start.index + start[0].length - 1;
    index < css.length;
    index++
  ) {
    if (css[index] === "{") {
      depth++;
    } else if (css[index] === "}") {
      depth--;
      if (depth === 0) {
        body = css.slice(start.index + start[0].length, index);
        break;
      }
    }
  }
  const tokens = new Map<string, string>();
  for (const raw of body.replace(COMMENT, "").split(";")) {
    const groups = DECLARATION.exec(raw)?.groups;
    if (groups) {
      tokens.set(groups.name, groups.value.replace(WHITESPACE, " "));
    }
  }
  return tokens;
}

const globalsCss = readFileSync(
  path.resolve(import.meta.dirname, "../app/(frontend)/globals.css"),
  "utf8"
);
const adminCss = readFileSync(
  path.resolve(import.meta.dirname, "../app/(payload)/custom.css"),
  "utf8"
);

const siteThemes = readThemeTokens(globalsCss);
const adminLight: TokenMap = readBlockTokens(adminCss, ":root");
const adminDark: TokenMap = new Map([
  ...adminLight,
  ...readBlockTokens(adminCss, "[data-theme='dark']"),
]);

function lab(colour: Colour): [number, number, number] {
  return [colour[0], colour[1], colour[2]];
}

function lch(colour: Colour): [number, number, number] {
  const hue = (Math.atan2(colour[2], colour[1]) * 180) / Math.PI;
  return [colour[0], Math.hypot(colour[1], colour[2]), (hue + 360) % 360];
}

function over(top: Colour, bottom: Colour): [number, number, number] {
  const alpha = top[3];
  return [
    top[0] * alpha + bottom[0] * (1 - alpha),
    top[1] * alpha + bottom[1] * (1 - alpha),
    top[2] * alpha + bottom[2] * (1 - alpha),
  ];
}

function requireToken(tokens: TokenMap, name: string): string {
  const value = tokens.get(name);
  if (!value) {
    throw new Error(`Missing token ${name}`);
  }
  return value;
}

describe("Payload admin palette matches globals.css", () => {
  it.each([
    ["--site-paper", "light", "--paper"],
    ["--site-foam", "light", "--foam"],
    ["--site-ink", "light", "--ink"],
    ["--ramp-grey-100", "light", "--paper-warm"],
    ["--ramp-grey-300", "light", "--border"],
    ["--ramp-grey-600", "dark", "--border"],
    ["--ramp-grey-700", "dark", "--surface-3"],
    ["--ramp-grey-800", "dark", "--background"],
    ["--ramp-grey-900", "dark", "--surface-1"],
    ["--ramp-blue-500", "light", "--burgundy"],
    ["--ramp-blue-400", "dark", "--blush"],
    ["--ramp-pale-blue-700", "dark", "--plate"],
    ["--ramp-red-600", "light", "--vermilion"],
    ["--ramp-dark-red-500", "light", "--vermilion"],
    ["--ramp-red-400", "dark", "--vermilion"],
  ] as const)(
    ":root %s equals globals.css %s %s",
    (adminToken, siteTheme, siteToken) => {
      const actual = resolveColour(`var(${adminToken})`, adminLight);
      const expected = resolveColour(
        `var(${siteToken})`,
        siteThemes[siteTheme]
      );
      expect(actual).toEqual(expected);
    }
  );

  it.each([
    ["--color-bg-elevated", "dark", "--surface-2"],
    ["--color-text", "dark", "--foam"],
    ["--color-icon", "dark", "--foam"],
  ] as const)(
    "dark %s equals globals.css %s %s",
    (adminToken, siteTheme, siteToken) => {
      const actual = resolveColour(`var(${adminToken})`, adminDark);
      const expected = resolveColour(
        `var(${siteToken})`,
        siteThemes[siteTheme]
      );
      expect(actual).toEqual(expected);
    }
  );

  it("translucent black ramp uses light --ink and white ramp uses dark --foam", () => {
    const lightInk = lab(resolveColour("var(--ink)", siteThemes.light));
    for (const step of [100, 200, 300, 400, 500, 600]) {
      const value = requireToken(adminLight, `--ramp-black-${step}`);
      expect(OKLCH_ALPHA.test(value), `--ramp-black-${step} has alpha`).toBe(
        true
      );
      expect(parseOklch(value), `--ramp-black-${step}`).toEqual(lightInk);
    }

    const darkFoam = lab(resolveColour("var(--foam)", siteThemes.dark));
    for (const step of [100, 200, 300, 400, 500, 600, 800]) {
      const value = requireToken(adminLight, `--ramp-white-${step}`);
      expect(OKLCH_ALPHA.test(value), `--ramp-white-${step} has alpha`).toBe(
        true
      );
      expect(parseOklch(value), `--ramp-white-${step}`).toEqual(darkFoam);
    }
  });

  it("accent ramp stays in the burgundy band and vermilion errors stay distinct", () => {
    const burgundyTokens = [
      "--ramp-blue-500",
      "--ramp-blue-600",
      "--ramp-blue-700",
      "--ramp-blue-800",
      "--ramp-blue-900",
      "--ramp-blue-1000",
      "--ramp-pale-blue-500",
      "--ramp-pale-blue-600",
      "--ramp-pale-blue-700",
      "--ramp-pale-blue-800",
    ];
    for (const name of burgundyTokens) {
      const [, chroma, hue] = lch(resolveColour(`var(${name})`, adminLight));
      expect(hue, `${name} hue ${hue.toFixed(1)}`).toBeGreaterThanOrEqual(8);
      expect(hue, `${name} hue ${hue.toFixed(1)}`).toBeLessThanOrEqual(18);
      expect(chroma, `${name} chroma`).toBeGreaterThanOrEqual(0.025);
    }

    const errorTokens = [
      "--ramp-red-400",
      "--ramp-red-500",
      "--ramp-red-600",
      "--ramp-dark-red-500",
    ];
    for (const name of errorTokens) {
      const [, chroma, hue] = lch(resolveColour(`var(${name})`, adminLight));
      expect(hue, `${name} hue ${hue.toFixed(1)}`).toBeGreaterThanOrEqual(28);
      expect(chroma, `${name} chroma`).toBeGreaterThanOrEqual(0.15);
    }
  });

  it.each([
    ["light", adminLight],
    ["dark", adminDark],
  ] as const)(
    "%s field borders reach 3:1 against the page (WCAG 1.4.11)",
    (_theme, tokens) => {
      const page = resolveColour("var(--color-bg)", tokens);
      for (const name of [
        "--field-color-border",
        "--field-color-border-hover",
      ]) {
        const line = over(resolveColour(`var(${name})`, tokens), page);
        expect(contrastRatio(line, lab(page)), name).toBeGreaterThanOrEqual(3);
      }
    }
  );

  it("the text editor's box takes the field border, not Payload's fainter one", () => {
    expect(
      readBlockTokens(adminCss, ".rich-text-lexical:not(.error)").get(
        "--lexical-border-color"
      )
    ).toBe("var(--field-color-border)");
  });

  it("login form text tokens reach WCAG AA (4.5:1) in both themes", () => {
    const lightBg = resolveColour("var(--color-bg)", adminLight);
    const white: Colour = [1, 0, 0, 1];
    const lightPairs: [string, Colour, Colour][] = [
      [
        "light primary text on page",
        resolveColour("var(--ramp-black-800)", adminLight),
        lightBg,
      ],
      [
        "light tertiary return link on page",
        resolveColour("var(--ramp-black-400)", adminLight),
        lightBg,
      ],
      [
        "light brand link on page",
        resolveColour("var(--ramp-blue-600)", adminLight),
        lightBg,
      ],
      [
        "light required mark on page",
        resolveColour("var(--ramp-red-600)", adminLight),
        lightBg,
      ],
      [
        "light login button text",
        white,
        resolveColour("var(--ramp-blue-500)", adminLight),
      ],
      // Payload 4 sets danger text on the danger fills (version-diff
      // deletions, chips) and on the secondary button (Revoke API key), whose
      // hover is grey-200 by day and grey-600 by night (ui/dist/css/colors.css).
      [
        "light danger text on danger pill",
        resolveColour("var(--color-text-danger)", adminLight),
        resolveColour("var(--ramp-red-300)", adminLight),
      ],
      [
        "light danger text on pale danger fill",
        resolveColour("var(--color-text-danger)", adminLight),
        resolveColour("var(--ramp-red-200)", adminLight),
      ],
      [
        "light danger text on pressed pale danger fill",
        resolveColour("var(--color-text-danger)", adminLight),
        // Payload's own mapping (ui/dist/css/colors.css) where unset.
        resolveColour(
          "var(--color-bg-danger-tertiary-pressed, var(--ramp-red-400))",
          adminLight
        ),
      ],
      [
        "light danger text on secondary button hover",
        resolveColour("var(--color-text-danger)", adminLight),
        resolveColour("var(--ramp-grey-200)", adminLight),
      ],
      [
        "light danger text on secondary surface",
        resolveColour("var(--color-text-danger)", adminLight),
        resolveColour("var(--ramp-grey-100)", adminLight),
      ],
    ];
    for (const [label, fg, bg] of lightPairs) {
      expect(
        contrastRatio(over(fg, bg), lab(bg)),
        label
      ).toBeGreaterThanOrEqual(4.5);
    }

    const darkBg = resolveColour("var(--color-bg)", adminDark);
    const darkBrand = resolveColour("var(--color-bg-brand)", adminDark);
    const darkPairs: [string, Colour, Colour][] = [
      [
        "dark primary text on page",
        resolveColour("var(--color-text)", adminDark),
        darkBg,
      ],
      [
        "dark tertiary return link on page",
        resolveColour("var(--ramp-white-400)", adminDark),
        darkBg,
      ],
      [
        "dark brand link on page",
        resolveColour("var(--ramp-blue-400)", adminDark),
        darkBg,
      ],
      [
        "dark required mark on page",
        resolveColour("var(--ramp-red-400)", adminDark),
        darkBg,
      ],
      [
        "dark login button text",
        resolveColour("var(--color-text-onbrand)", adminDark),
        darkBrand,
      ],
      [
        "dark selected brand text",
        resolveColour("var(--ramp-blue-400)", adminDark),
        resolveColour("var(--ramp-pale-blue-700)", adminDark),
      ],
      [
        "dark selected-hover brand text",
        resolveColour("var(--ramp-blue-400)", adminDark),
        resolveColour("var(--color-bg-selected-hover)", adminDark),
      ],
      [
        "dark danger text on pressed danger fill",
        resolveColour("var(--color-text-danger)", adminDark),
        resolveColour("var(--ramp-pale-red-600)", adminDark),
      ],
      [
        "dark danger text on danger pill",
        resolveColour("var(--color-text-danger)", adminDark),
        resolveColour("var(--ramp-pale-red-700)", adminDark),
      ],
      [
        "dark danger text on deepest danger fill",
        resolveColour("var(--color-text-danger)", adminDark),
        resolveColour("var(--ramp-pale-red-800)", adminDark),
      ],
      [
        "dark tertiary text on secondary button hover",
        resolveColour(
          "var(--color-text-tertiary, var(--ramp-white-400))",
          adminDark
        ),
        resolveColour("var(--ramp-grey-600)", adminDark),
      ],
      [
        "dark danger text on secondary button hover",
        resolveColour("var(--color-text-danger)", adminDark),
        resolveColour("var(--ramp-grey-600)", adminDark),
      ],
    ];
    for (const [label, fg, bg] of darkPairs) {
      expect(
        contrastRatio(over(fg, bg), lab(bg)),
        label
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});
