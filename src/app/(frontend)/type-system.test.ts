import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { describe, expect, test as it } from "vitest";

// The type system's contract: every face the CSS asks for exists as a real
// file (no synthesized bold or italic), and every size and tracking comes
// from the type tokens in globals.css.

const FRONTEND = import.meta.dirname;
const SRC = path.resolve(FRONTEND, "../..");
const read = (file: string) => readFileSync(file, "utf8");

const FAMILY = /variable: "(?<value>[^"]+)"/u;
const SRC_LIST = /src: \[(?<entries>[\s\S]*?)\n {2}\],/u;
const FILE = /(?:path|src): "(?<value>[^"]+)"/u;
const STYLE = /style: "(?<value>[^"]+)"/u;
const WEIGHT = /weight: "(?<value>[^"]+)"/u;
const CSS_FAMILY = /prop: "font-family", value: "(?<value>[^"]+)"/u;
const PRELOAD = /preload: (?<value>true|false)/u;
const SERIF_ROLE = /^\s*--font-serif:\s*(?<value>[^;]+);/mu;
const TEXT_TOKEN = /^\s*--text-(?<name>[a-z0-9]+):/gmu;
const FONT_SIZE = /font-size:\s*(?<value>[^;]+);/gu;
const LETTER_SPACING = /letter-spacing:\s*(?<value>[^;]+);/gu;
// The woodcut initial is sized from the paragraph's line grid.
const TOKEN_SIZE = /^var\(--(?:text-[a-z0-9-]+|initial-font)\)$/u;
const TOKEN_TRACKING = /^(?:var\(--tracking-[a-z-]+\)|normal)$/u;
const ARBITRARY_TYPE =
  /\b(?:text-\[[\d.]+(?:rem|px|em)\]|leading-\[[^\]]+\]|tracking-(?!label\b)[\w[\].-]+)/gu;
const SIZE_UTILITY =
  /(?<![\w-])text-(?<name>xs|sm|base|lg|\d?xl|note|label|display|prose)\b/gu;

/** WOFF2's table-tag index (spec §5.1); 63 means the tag follows inline. */
const KNOWN_TAGS =
  "cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill".match(
    /.{4}\s?/gu
  ) as string[];

function readBase128(buffer: Buffer, offset: number): [number, number] {
  let value = 0;
  for (let index = 0; index < 5; index++) {
    const byte = buffer[offset + index];
    value = value * 128 + (byte & 0x7f);
    if ((byte & 0x80) === 0) {
      return [value, offset + index + 1];
    }
  }
  throw new Error("Bad UIntBase128");
}

/** Reads the weight a WOFF2 file really provides: its wght axis, else OS/2. */
function fontWeights(file: string): { min: number; max: number } {
  const buffer = readFileSync(file);
  if (buffer.toString("latin1", 0, 4) !== "wOF2") {
    throw new Error(`${file} is not WOFF2`);
  }
  const numTables = buffer.readUInt16BE(12);
  let offset = 48;
  const tables: { tag: string; length: number }[] = [];
  for (let index = 0; index < numTables; index++) {
    const flags = buffer[offset++];
    let tag = KNOWN_TAGS[flags & 0x3f]?.slice(0, 4);
    if ((flags & 0x3f) === 63) {
      tag = buffer.toString("latin1", offset, offset + 4);
      offset += 4;
    }
    const version = flags >> 6;
    let length: number;
    [length, offset] = readBase128(buffer, offset);
    const transformed =
      tag === "glyf" || tag === "loca" ? version === 0 : version !== 0;
    if (transformed) {
      [length, offset] = readBase128(buffer, offset);
    }
    tables.push({ tag: tag ?? "", length });
  }
  const data = brotliDecompressSync(
    buffer.subarray(offset, offset + buffer.readUInt32BE(20))
  );
  const start = (tag: string) => {
    let position = 0;
    for (const table of tables) {
      if (table.tag === tag) {
        return position;
      }
      position += table.length;
    }
    return -1;
  };
  const fvar = start("fvar");
  if (fvar >= 0) {
    const axesOffset = fvar + data.readUInt16BE(fvar + 4);
    const axisCount = data.readUInt16BE(fvar + 8);
    const axisSize = data.readUInt16BE(fvar + 10);
    for (let index = 0; index < axisCount; index++) {
      const axis = axesOffset + index * axisSize;
      if (data.toString("latin1", axis, axis + 4) === "wght") {
        return {
          min: data.readInt32BE(axis + 4) / 65_536,
          max: data.readInt32BE(axis + 12) / 65_536,
        };
      }
    }
  }
  const weight = data.readUInt16BE(start("OS/2") + 4);
  return { min: weight, max: weight };
}

interface Face {
  /** Calls sharing a font-family declaration are one CSS family. */
  cssFamily: string;
  family: string;
  path: string;
  preload: boolean;
  style: string;
  weight: string;
}

/** Each localFont() call in fonts.ts, keyed by its CSS variable. */
function declaredFaces(): Face[] {
  const source = read(path.join(FRONTEND, "fonts.ts"));
  const faces: Face[] = [];
  for (const call of source.split("localFont({").slice(1)) {
    const body = call.slice(0, call.indexOf("\n});"));
    const family = FAMILY.exec(body)?.groups?.value ?? "";
    const top = body.replace(SRC_LIST, "");
    const entries = SRC_LIST.exec(body)?.groups?.entries;
    const field = (text: string, pattern: RegExp) =>
      pattern.exec(text)?.groups?.value ?? "";
    const chunks = entries ? entries.split("},") : [top];
    for (const chunk of chunks) {
      const file = field(chunk, FILE);
      if (file) {
        faces.push({
          cssFamily: field(top, CSS_FAMILY) || family,
          family,
          path: file,
          preload: field(top, PRELOAD) === "true",
          style: field(chunk, STYLE) || field(top, STYLE),
          weight: field(chunk, WEIGHT) || field(top, WEIGHT),
        });
      }
    }
  }
  return faces;
}

describe("font declarations", () => {
  const faces = declaredFaces();

  it("finds the declared faces", () => {
    expect(faces.length).toBeGreaterThan(3);
  });

  it.each(faces)(
    "$family $path $weight provides every weight it claims",
    (face) => {
      const [low, high = low] = face.weight.split(" ").map(Number);
      const real = fontWeights(path.join(FRONTEND, face.path));
      expect(low).toBeGreaterThanOrEqual(real.min);
      expect(high).toBeLessThanOrEqual(real.max);
    }
  );

  const serifFamily = faces.find((face) =>
    face.path.includes("newsreader-roman")
  )?.cssFamily;
  const serif = faces.filter((face) => face.cssFamily === serifFamily);

  // A declared family renames the faces, and next/font's variable keeps
  // its own name, which then has no faces: the role must name the
  // declared family, or every title falls back to Times.
  it("names the serif's declared family first in the serif role", () => {
    const role = SERIF_ROLE.exec(read(path.join(FRONTEND, "globals.css")))
      ?.groups?.value;
    expect(serifFamily).toBeTruthy();
    expect(role?.split(",")[0]?.trim()).toBe(`"${serifFamily}"`);
  });

  it("loads a real italic for the serif, which sets essays and captions", () => {
    expect(serif.map((face) => face.style).sort()).toEqual([
      "italic",
      "normal",
    ]);
  });

  it("preloads the serif's roman, which sets first-screen titles, and not its italic", () => {
    expect(
      Object.fromEntries(serif.map((face) => [face.style, face.preload]))
    ).toEqual({ italic: false, normal: true });
  });
});

const tokens = read(path.join(FRONTEND, "globals.css"));
const themeSizes = new Set(
  [...tokens.matchAll(TEXT_TOKEN)].map((match) => match.groups?.name)
);

describe("type scale", () => {
  const partials = readdirSync(path.join(FRONTEND, "_styles")).map((name) => ({
    css: read(path.join(FRONTEND, "_styles", name)),
    name,
  }));

  it.each(partials)("$name sets sizes and tracking from tokens", ({ css }) => {
    const sizes = [...css.matchAll(FONT_SIZE)]
      .map((match) => match.groups?.value.trim() ?? "")
      .filter((value) => !TOKEN_SIZE.test(value));
    const spacing = [...css.matchAll(LETTER_SPACING)]
      .map((match) => match.groups?.value.trim() ?? "")
      .filter((value) => !TOKEN_TRACKING.test(value));
    expect(sizes).toEqual([]);
    expect(spacing).toEqual([]);
  });

  const components = (dir: string): string[] =>
    readdirSync(dir, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".tsx") && !file.includes("(payload)"))
      .map((file) => path.join(dir, file));
  const files = components(SRC).filter(
    (file) => !file.includes(`${path.sep}admin${path.sep}`)
  );

  it("uses only token sizes, line heights and tracking in components", () => {
    const offenders: string[] = [];
    for (const file of files) {
      const source = read(file);
      const name = path.relative(SRC, file);
      for (const match of source.matchAll(ARBITRARY_TYPE)) {
        offenders.push(`${name}: ${match[0]}`);
      }
      for (const match of source.matchAll(SIZE_UTILITY)) {
        if (!themeSizes.has(match.groups?.name)) {
          offenders.push(`${name}: ${match[0]} has no --text token`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
