import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test as it, test } from "vitest";
import type { Colour, TokenMap } from "./css-tokens";
import { readThemeTokens, resolveColour } from "./css-tokens";
import { contrastRatio, parseOklch } from "./oklch";
import { palette } from "./palette";

const css = readFileSync(
  path.resolve(import.meta.dirname, "../app/(frontend)/globals.css"),
  "utf8"
);
const themes = readThemeTokens(css);

// WCAG 2.2 AA: 4.5:1 for text (1.4.3), 3:1 for focus indicators and
// meaningful marks (1.4.11). Gilt is held to the text bar because review
// eyebrows and scores are set in it.
const TEXT_ROLES = [
  "--fg-heading",
  "--fg-body",
  "--fg-muted",
  "--fg-label",
  "--fg-link",
  "--fg-link-visited",
  "--gilt",
  // State messages (.state-*) and activity-type labels are text too.
  "--accent-ink",
  "--success",
  "--warning",
  "--destructive",
  "--activity-watch",
  "--activity-series",
  "--activity-listen",
  "--activity-sport",
  "--activity-play",
  "--activity-visit",
  "--activity-learn",
] as const;
// A rubric tag's resting frame is the tag's only edge (it has no fill), so
// it is held to the mark bar too.
const MARKS = ["--ring", "--input", "--rubric-line"] as const;
const PLANES = {
  page: "--background",
  card: "--surface-1",
  well: "--surface-well",
} as const;
// Text that sits on the code mat (inline code, code chips, prose <pre>),
// including every syntax colour in a code block.
const CODE_MAT_TEXT = [
  "--fg-heading",
  "--fg-label",
  "--syntax-comment",
  "--syntax-keyword",
  "--syntax-string",
  "--syntax-number",
  "--syntax-function",
  "--syntax-punctuation",
] as const;

function lab(colour: Colour): [number, number, number] {
  return [colour[0], colour[1], colour[2]];
}

function opaque(name: string, tokens: TokenMap): Colour {
  const colour = resolveColour(`var(${name})`, tokens);
  if (colour[3] !== 1) {
    throw new Error(`${name} must be opaque to be measured`);
  }
  return colour;
}

/** Paints a translucent colour over an opaque one, in Oklab like the tokens. */
function over(top: Colour, bottom: Colour): Colour {
  const alpha = top[3];
  return [
    top[0] * alpha + bottom[0] * (1 - alpha),
    top[1] * alpha + bottom[1] * (1 - alpha),
    top[2] * alpha + bottom[2] * (1 - alpha),
    1,
  ];
}

describe.each(Object.entries(themes))("%s theme", (_theme, tokens) => {
  const planes = Object.entries(PLANES).map(
    ([plane, name]) => [plane, opaque(name, tokens)] as const
  );

  test.each(TEXT_ROLES)("%s reads at 4.5:1 on page, card and well", (role) => {
    const text = opaque(role, tokens);
    for (const [plane, background] of planes) {
      expect
        .soft(contrastRatio(lab(text), lab(background)), `${role} on ${plane}`)
        .toBeGreaterThanOrEqual(4.5);
    }
  });

  test.each(MARKS)("%s marks reach 3:1 on page, card and well", (mark) => {
    const colour = opaque(mark, tokens);
    for (const [plane, background] of planes) {
      expect
        .soft(
          contrastRatio(lab(colour), lab(background)),
          `${mark} on ${plane}`
        )
        .toBeGreaterThanOrEqual(3);
    }
  });

  test("a match's scoreline reads at 4.5:1 on the logo mat", () => {
    expect(
      contrastRatio(
        lab(opaque("--logo-mat-ink", tokens)),
        lab(opaque("--logo-mat", tokens))
      )
    ).toBeGreaterThanOrEqual(4.5);
  });

  test.each(CODE_MAT_TEXT)("%s reads at 4.5:1 on the code mat", (role) => {
    expect(
      contrastRatio(
        lab(opaque(role, tokens)),
        lab(opaque("--surface-code", tokens))
      )
    ).toBeGreaterThanOrEqual(4.5);
  });

  test("keeps the three planes visibly distinct", () => {
    const [page, card, well] = planes.map(([, colour]) => colour[0]);
    expect(Math.abs(card - well)).toBeGreaterThanOrEqual(0.02);
    expect(Math.abs(page - well)).toBeGreaterThanOrEqual(0.02);
    expect(Math.abs(page - card)).toBeGreaterThanOrEqual(0.04);
  });

  // The plate (masthead, legends, archive title plates): ivory titles and
  // muted lines, gold labels, all at the text bar; it stands clear of the
  // page and card planes around it.
  test.each(["--plate-ink", "--plate-muted", "--plate-gilt"])(
    "%s reads at 4.5:1 on the plate",
    (role) => {
      expect(
        contrastRatio(lab(opaque(role, tokens)), lab(opaque("--plate", tokens)))
      ).toBeGreaterThanOrEqual(4.5);
    }
  );

  test("sets the plate apart from the planes around it", () => {
    const plate = opaque("--plate", tokens)[0];
    for (const [plane, colour] of planes) {
      expect
        .soft(Math.abs(plate - colour[0]), `plate against ${plane}`)
        .toBeGreaterThanOrEqual(0.1);
    }
  });

  test("keeps scrim captions legible over white and black photographs", () => {
    const scrim = resolveColour("var(--scrim)", tokens);
    const text = opaque("--scrim-foreground", tokens);
    for (const photo of [
      [1, 0, 0, 1],
      [0, 0, 0, 1],
    ] as const) {
      expect(
        contrastRatio(lab(text), lab(over(scrim, photo)))
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
});

// The woodcut initial by day (prose.css): the letter is cut from a merlot
// block to the well, and its rule and diamonds are gilt laid on the block.
describe("woodcut initial, light theme", () => {
  const tokens = themes.light;
  const block = () => opaque("--woodcut-ink", tokens);

  it("the cut letter reads at 4.5:1 on its merlot block", () => {
    expect(
      contrastRatio(lab(opaque("--surface-well", tokens)), lab(block()))
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("the gilt rule and diamonds reach 3:1 on the merlot block", () => {
    expect(
      contrastRatio(lab(opaque("--gilt-on-ink", tokens)), lab(block()))
    ).toBeGreaterThanOrEqual(3);
  });
});

const MARK_STROKE_RULE =
  /\.rubric-jewel:where\(\[data-mark\]\)\s+svg\s*\{[^}]*stroke:\s*currentColor/su;

describe("dark hairline tool marks", () => {
  it("lifts dark tool mark lightness and reinforces hairline SVGs so thin icons stay clear on the merlot well", () => {
    const lightness = Number(themes.dark.get("--jewel-mark-lightness"));
    expect(lightness).toBeGreaterThanOrEqual(0.9);
    const cardsCss = readFileSync(
      path.resolve(import.meta.dirname, "../app/(frontend)/_styles/cards.css"),
      "utf8"
    );
    expect(cardsCss).toMatch(MARK_STROKE_RULE);
  });
});

/** Lightness, chroma and hue (0-360) of an Oklab colour. */
function lch(colour: Colour): [number, number, number] {
  const hue = (Math.atan2(colour[2], colour[1]) * 180) / Math.PI;
  return [colour[0], Math.hypot(colour[1], colour[2]), (hue + 360) % 360];
}

// The identity is burgundy and ivory, with gold as illumination. Burgundy,
// oxblood and merlot references (Pantone 19-1617 Burgundy, Bordeaux #4C1C24,
// Merlot #73343A, the Merlot Charm merlot #632535) sit at OKLCH hue 5-19;
// under about 8 a light burgundy turns rose, over about 20 a dark one turns
// brick or brown. Ivory papers and paints that still read as ivory
// (Farrow & Ball Pointing and Wimborne White, Stripe Press, the London
// Review of Books) carry chroma 0.009-0.02; Lime White at 0.029 already
// reads stone-cream, and the old page at 0.04 read sandy beige.
const BURGUNDY_HUE = [8, 18] as const;
const BURGUNDY_MIN_CHROMA = 0.025;
const IVORY_MAX_CHROMA = 0.02;
const IVORY_HUE = [70, 95] as const;
const GOLD_HUE = [76, 92] as const;

describe("burgundy and ivory identity", () => {
  const inBand = (value: number, [low, high]: readonly [number, number]) =>
    value >= low && value <= high;

  it.each([
    ["light", "--ink"],
    ["light", "--primary"],
    ["light", "--fg-label"],
    ["light", "--fg-link"],
    ["light", "--ornament-ink"],
    ["dark", "--background"],
    ["dark", "--surface-1"],
    ["dark", "--surface-well"],
  ] as const)("%s %s is burgundy", (theme, name) => {
    const [, chroma, hue] = lch(opaque(name, themes[theme]));
    expect(inBand(hue, BURGUNDY_HUE), `hue ${hue.toFixed(1)}`).toBe(true);
    expect(chroma).toBeGreaterThanOrEqual(BURGUNDY_MIN_CHROMA);
  });

  // Rafa, 2026-12-01: "make light mode carry more burgundy than it does
  // purple now". Every colour moment of the day theme (the crest band, the
  // woodcut block, buttons, labels, links, the activity tint and the
  // accents) must read as burgundy, not near-black: in the band and at least
  // as saturated as the old aubergine accents were (the old link mauve,
  // --wave-blue, had chroma 0.075; labels 0.064, buttons 0.042).
  const OLD_AUBERGINE_ACCENT_CHROMA = 0.075;
  it.each([
    "--ornament-ink",
    "--woodcut-ink",
    "--primary",
    "--fg-label",
    "--fg-link",
    "--activity-watch",
    "--accent-ink",
    "--ornament-accent",
  ])("light %s is a burgundy colour moment", (name) => {
    const [, chroma, hue] = lch(opaque(name, themes.light));
    expect(inBand(hue, BURGUNDY_HUE), `hue ${hue.toFixed(1)}`).toBe(true);
    expect(chroma).toBeGreaterThanOrEqual(OLD_AUBERGINE_ACCENT_CHROMA);
  });

  // Rafa, 2026-12-01: "on both modes it should be obvious what our palette
  // is". The plate is burgundy in both themes, and the night planes are
  // wine: in the band, with chroma a near-black would not carry.
  const WINE_MIN_CHROMA = 0.04;
  it.each(["light", "dark"] as const)("%s plate is burgundy", (theme) => {
    const [, chroma, hue] = lch(opaque("--plate", themes[theme]));
    expect(inBand(hue, BURGUNDY_HUE), `hue ${hue.toFixed(1)}`).toBe(true);
    expect(chroma).toBeGreaterThanOrEqual(OLD_AUBERGINE_ACCENT_CHROMA);
  });

  it.each(Object.values(PLANES))("dark %s reads as wine", (name) => {
    const [, chroma, hue] = lch(opaque(name, themes.dark));
    expect(inBand(hue, BURGUNDY_HUE), `hue ${hue.toFixed(1)}`).toBe(true);
    expect(chroma).toBeGreaterThanOrEqual(WINE_MIN_CHROMA);
  });

  it.each(Object.values(PLANES))("light %s is ivory, not beige", (name) => {
    const [, chroma, hue] = lch(opaque(name, themes.light));
    expect(chroma).toBeLessThanOrEqual(IVORY_MAX_CHROMA);
    expect(inBand(hue, IVORY_HUE), `hue ${hue.toFixed(1)}`).toBe(true);
  });

  it.each(["light", "dark"] as const)("%s gilt is gold", (theme) => {
    const [, , hue] = lch(opaque("--gilt", themes[theme]));
    expect(inBand(hue, GOLD_HUE), `hue ${hue.toFixed(1)}`).toBe(true);
  });

  // A palette name means one colour family in both themes. Night planes are
  // named by role (--surface-*), so nothing dark is ever called paper.
  it.each(["light", "dark"] as const)(
    "%s names hold their meaning",
    (theme) => {
      const lightness = (name: string) => opaque(name, themes[theme])[0];
      expect(lightness("--paper")).toBeGreaterThan(0.85);
      expect(lightness("--foam")).toBeGreaterThan(0.85);
      expect(lightness("--ink")).toBeLessThan(0.3);
    }
  );

  // Errors are vermilion: past burgundy's band and far more saturated, so
  // a red message never reads as a burgundy label.
  it.each(["light", "dark"] as const)(
    "%s errors stay apart from burgundy",
    (theme) => {
      const [, chroma, hue] = lch(opaque("--destructive", themes[theme]));
      expect(hue).toBeGreaterThanOrEqual(BURGUNDY_HUE[1] + 10);
      expect(chroma).toBeGreaterThanOrEqual(0.15);
    }
  );
});

describe("palette constant", () => {
  it.each(
    Object.entries(palette).flatMap(([theme, colours]) =>
      Object.entries(colours).map(([name, value]) => [theme, name, value])
    )
  )("%s %s matches globals.css", (theme, name, value) => {
    const tokens = themes[theme as keyof typeof themes];
    expect(lab(resolveColour(`var(${name})`, tokens))).toEqual(
      parseOklch(value)
    );
  });
});
