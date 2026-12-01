// Resolves colour custom properties from globals.css the way the browser
// does for the html element (`:root`, plus `.dark` in dark mode), so tests
// can check contrast on the real token values. Supports the forms the token
// file uses: oklch(), var() with fallbacks, color-mix(in oklab, …) and the
// keywords black, white and transparent.
import { parseOklch } from "./oklch";

/** Oklab lightness, a, b and alpha. */
export type Colour = readonly [number, number, number, number];
export type TokenMap = ReadonlyMap<string, string>;

function blockBody(css: string, selector: string): string {
  const start = new RegExp(
    `^${selector.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")} \\{`,
    "mu"
  ).exec(css);
  if (!start) {
    throw new Error(`No top-level ${selector} block`);
  }
  let depth = 0;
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
        return css.slice(start.index + start[0].length, index);
      }
    }
  }
  throw new Error(`Unclosed ${selector} block`);
}

function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of text) {
    if (char === "(") {
      depth++;
    } else if (char === ")") {
      depth--;
    }
    if (char === separator && depth === 0) {
      parts.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  parts.push(current);
  return parts;
}

function declarations(body: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const declaration of splitTopLevel(body.replace(COMMENT, ""), ";")) {
    const groups = DECLARATION.exec(declaration)?.groups;
    if (groups) {
      tokens.set(groups.name, groups.value.replace(WHITESPACE, " "));
    }
  }
  return tokens;
}

/** Token maps for each theme: dark mode is `:root` overridden by `.dark`. */
export function readThemeTokens(css: string): {
  dark: TokenMap;
  light: TokenMap;
} {
  const light = declarations(blockBody(css, ":root"));
  const dark = new Map([...light, ...declarations(blockBody(css, ".dark"))]);
  return { light, dark };
}

const COMMENT = /\/\*[\s\S]*?\*\//gu;
const WHITESPACE = /\s+/gu;
const DECLARATION = /^\s*(?<name>--[\w-]+)\s*:\s*(?<value>[\s\S]+?)\s*$/u;
const MIX_STOP = /^(?<expression>[\s\S]+?)\s+(?<weight>[\d.]+)%$/u;
const OKLCH_ALPHA = /\/\s*(?<alpha>[\d.]+)\s*\)$/u;
const VAR = /^var\(\s*(?<name>--[\w-]+)\s*(?:,(?<fallback>[\s\S]+))?\)$/u;
const COLOR_MIX = /^color-mix\(\s*in oklab\s*,(?<stops>[\s\S]+)\)$/u;

const KEYWORDS: Record<string, Colour> = {
  black: [0, 0, 0, 1],
  white: [1, 0, 0, 1],
  transparent: [0, 0, 0, 0],
};

function mixOklab(
  first: Colour,
  firstWeight: number,
  second: Colour,
  secondWeight: number
): Colour {
  const total = firstWeight + secondWeight;
  const p1 = firstWeight / total;
  const p2 = secondWeight / total;
  const alpha = first[3] * p1 + second[3] * p2;
  const channel = (index: 0 | 1 | 2) =>
    alpha === 0
      ? 0
      : (first[index] * first[3] * p1 + second[index] * second[3] * p2) / alpha;
  // Weights under 100% scale the result's alpha (CSS Color 5 §2.1).
  const scale = Math.min(1, total / 100);
  return [channel(0), channel(1), channel(2), alpha * scale];
}

function parseMixStop(stop: string): { expression: string; weight?: number } {
  const groups = MIX_STOP.exec(stop.trim())?.groups;
  return groups
    ? { expression: groups.expression, weight: Number(groups.weight) }
    : { expression: stop.trim() };
}

export function resolveColour(
  expression: string,
  tokens: TokenMap,
  seen: readonly string[] = []
): Colour {
  const value = expression.trim();
  if (value in KEYWORDS) {
    return KEYWORDS[value];
  }
  if (value.startsWith("oklch(")) {
    const [l, a, b] = parseOklch(value);
    const alpha = OKLCH_ALPHA.exec(value)?.groups?.alpha;
    return [l, a, b, alpha ? Number(alpha) : 1];
  }
  const variable = VAR.exec(value)?.groups;
  if (variable) {
    const { name, fallback } = variable;
    if (seen.includes(name)) {
      throw new Error(`Token cycle: ${[...seen, name].join(" → ")}`);
    }
    const definition = tokens.get(name) ?? fallback;
    if (definition === undefined) {
      throw new Error(`Undefined token ${name}`);
    }
    return resolveColour(definition, tokens, [...seen, name]);
  }
  const mix = COLOR_MIX.exec(value)?.groups;
  if (mix) {
    const [first, second] = splitTopLevel(mix.stops, ",").map(parseMixStop);
    const w1 = first.weight ?? 100 - (second.weight ?? 50);
    const w2 = second.weight ?? 100 - w1;
    return mixOklab(
      resolveColour(first.expression, tokens, seen),
      w1,
      resolveColour(second.expression, tokens, seen),
      w2
    );
  }
  throw new Error(`Unsupported colour expression: ${value}`);
}
