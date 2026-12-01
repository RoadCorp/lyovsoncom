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
] as const;
// A rubric tag's resting frame is the tag's only edge (it has no fill), so
// it is held to the mark bar too.
const MARKS = ["--ring", "--input", "--rubric-line"] as const;
const PLANES = {
  page: "--background",
  card: "--surface-1",
  well: "--surface-well",
} as const;
// Text that sits on the code mat (inline code, code chips, prose <pre>).
const CODE_MAT_TEXT = ["--fg-heading", "--fg-label"] as const;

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

// The woodcut initial by day (prose.css): the letter is cut from an ink
// block to the well, and its rule and diamonds are gilt laid on the ink.
describe("woodcut initial, light theme", () => {
  const tokens = themes.light;
  const block = opaque("--ink", tokens);

  it("the cut letter reads at 4.5:1 on its ink block", () => {
    expect(
      contrastRatio(lab(opaque("--surface-well", tokens)), lab(block))
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("the gilt rule and diamonds reach 3:1 on the ink block", () => {
    expect(
      contrastRatio(lab(opaque("--gilt-on-ink", tokens)), lab(block))
    ).toBeGreaterThanOrEqual(3);
  });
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
