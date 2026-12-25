import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// The shape system's contract, beside the type system's: corners come from
// the --radius steps in globals.css, and space from Tailwind's half steps.

const FRONTEND = import.meta.dirname;
const SRC = path.resolve(FRONTEND, "../..");
const STEP = 0.125;

const BORDER_RADIUS = /border-[a-z-]*radius:\s*(?<value>[^;]+);/gu;
const TOKEN_RADIUS =
  /^(?:var\(--radius-(?:tag|2xs|xs|sm|md|lg|xl)\)|999px|inherit|0)$/u;
const SOURCE_FILE = /\.tsx?$/u;
const TEST_FILE = /\.test\.tsx?$/u;
const LINE_COMMENT = /^\s*\/\/.*$/gmu;
const COMMENT = /\/\*[\s\S]*?\*\//gu;
const CALC = /calc\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/gu;
const SPACING =
  /(?:^|[\s{;])(?<property>(?:margin|padding)[a-z-]*|(?:row-|column-)?gap|--[a-z-]*(?:gap|padding)[a-z-]*):\s*(?<value>[^;]+);/gu;
const LENGTH = /(?<value>\d*\.?\d+)(?<unit>rem|px)/gu;
const CORNER_CLASS = /(?<![\w-])rounded(?!\w)(?:-(?:\w+|\[[^\]]*\]))*/gu;
const STEP_CLASS =
  /^rounded-(?:(?:[trblse]|[trbl]{2}|[se]{2})-)?(?:tag|2xs|xs|sm|md|lg|xl|full|none)$/u;
/** A component writes no length in brackets (p-[5px_7px]), and Tailwind's
 * quarter steps (gap-1.25 is 0.3125rem) fall between ours. */
const SPACE_CLASS =
  /(?<![\w-])-?(?:[mp][trblxyse]?|gap(?:-[xy])?|space-[xy])-(?:\d*\.(?:25|75)(?!\d)|\[(?:[^\]]*[^\w.\]])?[\d.]+(?:rem|px)[^\]]*\])/gu;

const sheets = [
  "globals.css",
  ...readdirSync(path.join(FRONTEND, "_styles")).map((name) =>
    path.join("_styles", name)
  ),
].map((name) => ({
  css: readFileSync(path.join(FRONTEND, name), "utf8").replace(COMMENT, ""),
  name,
}));

/** A 1px hairline lines up with a border; the rest sits on a half step. */
function isOffScale({ groups }: RegExpExecArray): boolean {
  const value = Number(groups?.value);
  if (groups?.unit === "px") {
    return value !== 1 && !Number.isInteger(value / 16 / STEP);
  }
  return !Number.isInteger(value / STEP);
}

describe("shape system", () => {
  it.each(sheets)(
    "$name takes its corners from the radius steps",
    ({ css }) => {
      const offenders = [...css.matchAll(BORDER_RADIUS)]
        .map((match) => match.groups?.value.trim() ?? "")
        .filter((value) => !TOKEN_RADIUS.test(value));
      expect(offenders).toEqual([]);
    }
  );

  // A calc() is an optical correction and explains itself where it stands.
  it.each(sheets)("$name spaces in half steps", ({ css }) => {
    const offenders = [...css.matchAll(SPACING)]
      .filter((match) =>
        [
          ...(match.groups?.value ?? "").replace(CALC, "").matchAll(LENGTH),
        ].some(isOffScale)
      )
      .map((match) => `${match.groups?.property}: ${match.groups?.value}`);
    expect(offenders).toEqual([]);
  });

  // The whole source, not its quoted strings: a class name can sit in a
  // template literal or a constant in a plain .ts file as well.
  it("uses the same steps in components", () => {
    const offenders: string[] = [];
    for (const file of readdirSync(SRC, {
      encoding: "utf8",
      recursive: true,
    })) {
      if (!SOURCE_FILE.test(file) || TEST_FILE.test(file)) {
        continue;
      }
      const source = readFileSync(path.join(SRC, file), "utf8")
        .replace(COMMENT, "")
        .replace(LINE_COMMENT, "");
      const corners = [...source.matchAll(CORNER_CLASS)].filter(
        ([shape]) => !STEP_CLASS.test(shape)
      );
      for (const [shape] of [...corners, ...source.matchAll(SPACE_CLASS)]) {
        offenders.push(`${file}: ${shape}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
