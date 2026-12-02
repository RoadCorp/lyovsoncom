import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test as it } from "vitest";
import { readThemeTokens, resolveColour } from "@/utilities/css-tokens";
import { contrastRatio } from "@/utilities/oklch";

// The interaction contract: hover is for pointers that hover, motion comes
// from the timing tokens in globals.css, focus has one look, and the code
// button stays legible when hovered.

const FRONTEND = import.meta.dirname;
const SRC = path.resolve(FRONTEND, "../..");
const read = (file: string) => readFileSync(file, "utf8");

const stylesheets = [
  { name: "globals.css", css: read(path.join(FRONTEND, "globals.css")) },
  ...readdirSync(path.join(FRONTEND, "_styles")).map((name) => ({
    name,
    css: read(path.join(FRONTEND, "_styles", name)),
  })),
];

const components = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .filter(
    (file) =>
      file.endsWith(".tsx") &&
      !file.includes("(payload)") &&
      !file.includes(`${path.sep}admin${path.sep}`) &&
      !file.includes(`${path.sep}collections${path.sep}`)
  )
  .map((file) => ({ name: file, source: read(path.join(SRC, file)) }));

interface Rule {
  /** Every enclosing at-rule prelude, outermost first. */
  atRules: string[];
  body: string;
  selector: string;
}

const COMMENT = /\/\*[\s\S]*?\*\//gu;
const TOKEN_NAME = /^\s*(?<name>--(?:duration|ease)-[a-z]+):/gmu;
const RING_OUTLINE = /outline:\s*2px solid var\(--ring\)/u;
const FOCUS_DRAWING = /outline|box-shadow|::before/u;
const FOCUS_UTILITY =
  /(?<![\w-])(?:ui-focus-ring|focus-visible:ring[\w[\]/-]*|focus-visible:outline[\w[\]/-]*|outline-none|outline-ring[\w/]*)(?![\w-])/gu;
const CODE_VARIANT = /^\s*code:\s*"(?<classes>[^"]+)"/mu;
const BUTTON_CLASS = /<Button[^>]*className=/u;
const HOVER_TEXT = /hover:text-(?<role>fg-[a-z]+)/u;
const SCRIPTED = /useState|useEffect|addEventListener/u;
const MOTION_UTILITY =
  /(?<![\w-])(?:duration-\d+|ease-(?:in|out|in-out|linear)|transition-all)(?![\w-])/gu;
const CSS_PADDING = /padding\s*:/u;
const CSS_NEG_MARGIN = /margin\s*:\s*-/u;
const CSS_ROW_GAP = /row-gap\s*:/u;

/** Splits a stylesheet into style rules with their enclosing at-rules. */
function rules(css: string): Rule[] {
  const text = css.replace(COMMENT, "");
  const found: Rule[] = [];
  const stack: { prelude: string; isAt: boolean }[] = [];
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === "{") {
      const prelude = text
        .slice(start, index)
        .split(";")
        .at(-1)
        ?.trim() as string;
      stack.push({ prelude, isAt: prelude.startsWith("@") });
      start = index + 1;
    } else if (char === "}") {
      const block = stack.pop();
      if (block && !block.isAt) {
        found.push({
          atRules: stack.filter((s) => s.isAt).map((s) => s.prelude),
          body: text.slice(start, index),
          selector: block.prelude,
        });
      }
      start = index + 1;
    }
  }
  return found;
}

const HOVER_QUERY = /\(hover:\s*hover\)/u;

describe("hover", () => {
  it.each(stylesheets)(
    "$name gates every :hover rule on (hover: hover)",
    ({ css }) => {
      const ungated = rules(css)
        .filter((rule) => rule.selector.includes(":hover"))
        .filter((rule) => !rule.atRules.some((at) => HOVER_QUERY.test(at)))
        .map((rule) => rule.selector.replace(/\s+/gu, " "));
      expect(ungated).toEqual([]);
    }
  );
});

// Timing properties may name only the tokens (or 0s, or linear, which a
// scroll-driven animation needs to map progress one to one).
const TIMING_PROPERTY =
  /(?:^|[;{\s])(?<property>transition(?:-duration|-delay|-timing-function)?|animation(?:-duration|-delay|-timing-function)?)\s*:\s*(?<value>[^;]+)/gu;
const TIME_LITERAL = /(?<![\w-])(?!0m?s\b)\d*\.?\d+m?s\b/u;
const EASING_LITERAL =
  /cubic-bezier\(|steps\(|(?<![\w-])(?:ease|ease-in|ease-out|ease-in-out)(?![\w-])/u;
const TOKEN_DEFINITION = /--(?:duration|ease)-[a-z]+\s*:/u;

describe("motion", () => {
  it.each(stylesheets)("$name times motion with the tokens only", ({ css }) => {
    const literals: string[] = [];
    for (const rule of rules(css)) {
      for (const match of rule.body.matchAll(TIMING_PROPERTY)) {
        const value = match.groups?.value ?? "";
        if (TIME_LITERAL.test(value) || EASING_LITERAL.test(value)) {
          literals.push(
            `${rule.selector} { ${match.groups?.property}: ${value.trim()} }`
          );
        }
      }
    }
    expect(literals).toEqual([]);
  });

  it("defines three durations and two easings", () => {
    const globals = stylesheets[0].css;
    const names = [...globals.matchAll(TOKEN_NAME)]
      .map((match) => match.groups?.name ?? "")
      .filter((name, index, all) => all.indexOf(name) === index);
    expect(names.sort()).toEqual([
      "--duration-fast",
      "--duration-page",
      "--duration-settle",
      "--ease-exit",
      "--ease-settle",
    ]);
    expect(
      stylesheets
        .filter(({ name }) => name !== "globals.css")
        .filter(({ css }) => TOKEN_DEFINITION.test(css))
        .map(({ name }) => name)
    ).toEqual([]);
  });

  it("leaves no literal durations or easings in components", () => {
    const offenders = components.flatMap(({ name, source }) =>
      [...source.matchAll(MOTION_UTILITY)].map(
        (match) => `${name}: ${match[0]}`
      )
    );
    expect(offenders).toEqual([]);
  });
});

describe("focus", () => {
  it("draws focus with one outline from the base layer", () => {
    const focus = rules(stylesheets[0].css).filter(
      (rule) => rule.selector === ":focus-visible"
    );
    expect(focus).toHaveLength(1);
    expect(focus[0].atRules).toEqual(["@layer base"]);
    expect(focus[0].body).toMatch(RING_OUTLINE);
  });

  it("has no second focus mechanism", () => {
    const css = stylesheets.flatMap(({ name, css: text }) =>
      rules(text)
        .filter(
          (rule) =>
            rule.selector.includes("focus") &&
            rule.selector !== ":focus-visible" &&
            FOCUS_DRAWING.test(rule.body + rule.selector)
        )
        .map((rule) => `${name}: ${rule.selector}`)
    );
    const tsx = components.flatMap(({ name, source }) =>
      [...source.matchAll(FOCUS_UTILITY)].map((match) => `${name}: ${match[0]}`)
    );
    expect([...css, ...tsx]).toEqual([]);
  });

  it("leaves room inside .card-byline so overflow: clip never slices :focus-visible", () => {
    const cards =
      stylesheets.find(({ name }) => name === "cards.css")?.css ?? "";
    const byline = rules(cards).find(
      (rule) => rule.selector === ".card-byline"
    );
    expect(byline).toBeDefined();
    // Either the clip box is padded out (with matching negative margin and
    // row-gap so wrapped lines stay clipped) or byline links turn the ring
    // inward via --ring-offset.
    expect(byline?.body).toMatch(CSS_PADDING);
    expect(byline?.body).toMatch(CSS_NEG_MARGIN);
    expect(byline?.body).toMatch(CSS_ROW_GAP);
  });
});

describe("code button", () => {
  const button = read(path.join(SRC, "components/ui/button.tsx"));
  const code = CODE_VARIANT.exec(button)?.groups?.classes;
  const copy = read(path.join(SRC, "blocks/Code/copy-button.tsx"));

  it("the copy button uses the code variant and nothing else", () => {
    expect(copy).toContain('variant="code"');
    expect(copy).not.toMatch(BUTTON_CLASS);
  });

  it.each(Object.entries(readThemeTokens(stylesheets[0].css)))(
    "its hover text reads at 4.5:1 on the code mat (%s)",
    (_theme, tokens) => {
      const hover = HOVER_TEXT.exec(code ?? "")?.groups?.role;
      expect(hover, "the code variant names a hover text role").toBeTruthy();
      const text = resolveColour(`var(--${hover})`, tokens);
      const mat = resolveColour("var(--surface-code)", tokens);
      expect(
        contrastRatio([text[0], text[1], text[2]], [mat[0], mat[1], mat[2]])
      ).toBeGreaterThanOrEqual(4.5);
    }
  );
});

describe("reading progress", () => {
  const component = read(path.join(SRC, "components/reading-progress.tsx"));
  const prose = stylesheets.find(({ name }) => name === "prose.css")?.css ?? "";

  it("is drawn by a scroll timeline, not by React state", () => {
    expect(component).not.toMatch(SCRIPTED);
    const bar = rules(prose).find(
      (rule) =>
        rule.selector === ".reading-progress-bar" &&
        rule.body.includes("animation-timeline")
    );
    expect(bar?.atRules).toEqual(
      expect.arrayContaining(["@supports (animation-timeline: scroll())"])
    );
  });
});
