// OKLCH → sRGB for places that cannot read CSS custom properties (Satori OG
// images, browser chrome metadata) and for the contrast test. Matrices from
// Björn Ottosson's Oklab reference implementation.

type Oklab = readonly [number, number, number];
type Rgb = readonly [number, number, number];

const OKLCH_PATTERN =
  /^oklch\(\s*(?<lightness>[\d.]+)\s+(?<chroma>[\d.]+)\s+(?<hue>[\d.]+)\s*(?:\/\s*[\d.]+\s*)?\)$/u;

export function parseOklch(value: string): Oklab {
  const groups = OKLCH_PATTERN.exec(value.trim())?.groups;
  if (!groups) {
    throw new Error(`Not an oklch() colour: ${value}`);
  }
  const [lightness, chroma, hue] = [
    groups.lightness,
    groups.chroma,
    groups.hue,
  ].map(Number);
  const radians = (hue * Math.PI) / 180;
  return [lightness, chroma * Math.cos(radians), chroma * Math.sin(radians)];
}

function oklabToLinearSrgb([l, a, b]: Oklab): Rgb {
  const l_ = (l + 0.396_337_777_4 * a + 0.215_803_757_3 * b) ** 3;
  const m_ = (l - 0.105_561_345_8 * a - 0.063_854_172_8 * b) ** 3;
  const s_ = (l - 0.089_484_177_5 * a - 1.291_485_548 * b) ** 3;
  return [
    4.076_741_662_1 * l_ - 3.307_711_591_3 * m_ + 0.230_969_929_2 * s_,
    -1.268_438_004_6 * l_ + 2.609_757_401_1 * m_ - 0.341_319_396_5 * s_,
    -0.004_196_086_3 * l_ - 0.703_418_614_7 * m_ + 1.707_614_701 * s_,
  ];
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function encodeSrgb(linear: number): number {
  const c = clamp01(linear);
  return c <= 0.003_130_8 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

/** `#rrggbb` for an `oklch(L C H)` string, gamut-clipped per channel. */
export function oklchToHex(value: string): string {
  return `#${oklabToLinearSrgb(parseOklch(value))
    .map((channel) =>
      Math.round(encodeSrgb(channel) * 255)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;
}

/** Legacy `rgba(r, g, b, alpha)`, the form every renderer (Satori too) reads. */
export function oklchToRgba(value: string, alpha: number): string {
  const [r, g, b] = oklabToLinearSrgb(parseOklch(value)).map((channel) =>
    Math.round(encodeSrgb(channel) * 255)
  );
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** WCAG 2.x relative luminance of an Oklab colour (gamut-clipped). */
function relativeLuminance(colour: Oklab): number {
  const [r, g, b] = oklabToLinearSrgb(colour).map(clamp01);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(first: Oklab, second: Oklab): number {
  const [light, dark] = [relativeLuminance(first), relativeLuminance(second)]
    .sort((x, y) => x - y)
    .reverse();
  return (light + 0.05) / (dark + 0.05);
}
