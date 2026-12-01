/**
 * Geometry for the woodcut ornaments, drawn from the crest
 * (public/brand/lyovson-crest-mark-black.png): solid ink with the lines cut
 * out, never outlines. Every size is in CSS pixels, so the marks share one
 * stroke scale at any card size: ink lines and cut lines are MARK_STROKE
 * wide (2px), never hairlines.
 */

export const MARK_STROKE = 2;

export type Point = readonly [number, number];

const round = (value: number) => Math.round(value * 100) / 100;
const point = ([x, y]: Point) => `${round(x)} ${round(y)}`;
export const polyline = (points: readonly Point[]) =>
  `M${points.map(point).join("L")}`;

/* ── Eternity clasp ──────────────────────────────────────────────────────
   The crest's clasp is a square frame holding a woven hash: two strands
   each way, crossing over and under in turn, each tied into the frame. Set
   on its point it reads as the interlocked meander. Measured on the crest:
   line 12, cell 20, under-gap 4 (of a 108 square). Here the line is the mark
   stroke and the gap is widened so it stays open at 2x and 1x. */
const CLASP_LINE = MARK_STROKE;
const CLASP_CELL = 4;
const CLASP_GAP = 1.5;
const CLASP_SIDE = 4 * CLASP_LINE + 3 * CLASP_CELL;

/** Width and height of the clasp's diamond (its diagonal). */
export const CLASP_SIZE = round(CLASP_SIDE * Math.SQRT2);

function diamondFrom(side: number) {
  const half = (side * Math.SQRT2) / 2;
  const centre = side / 2;
  return ([x, y]: Point): Point => [
    half + (x - centre - (y - centre)) / Math.SQRT2,
    half + (x - centre + (y - centre)) / Math.SQRT2,
  ];
}

function quad(
  map: (p: Point) => Point,
  x0: number,
  y0: number,
  x1: number,
  y1: number
) {
  return `${polyline([
    map([x0, y0]),
    map([x1, y0]),
    map([x1, y1]),
    map([x0, y1]),
  ])}Z`;
}

function drawClasp() {
  const map = diamondFrom(CLASP_SIDE);
  const l = CLASP_LINE;
  const g = CLASP_GAP;
  const end = CLASP_SIDE - l;
  // The two strand positions each way: [start, end] of the line.
  const first = [l + CLASP_CELL, 2 * l + CLASP_CELL] as const;
  const second = [2 * l + 2 * CLASP_CELL, 3 * l + 2 * CLASP_CELL] as const;
  return [
    quad(map, 0, 0, CLASP_SIDE, CLASP_SIDE),
    quad(map, l, l, end, end),
    // First row passes under the first column, over the second.
    quad(map, l, first[0], first[0] - g, first[1]),
    quad(map, first[1] + g, first[0], end, first[1]),
    // Second row passes over the first column, under the second.
    quad(map, l, second[0], second[0] - g, second[1]),
    quad(map, second[1] + g, second[0], end, second[1]),
    // First column passes under the second row.
    quad(map, first[0], l, first[1], second[0] - g),
    quad(map, first[0], second[1] + g, first[1], end),
    // Second column passes under the first row.
    quad(map, second[0], l, second[1], first[0] - g),
    quad(map, second[0], first[1] + g, second[1], end),
  ].join("");
}

/** The clasp as one even-odd path in a CLASP_SIZE square. */
export const CLASP_PATH = drawClasp();

/* ── Jewel ───────────────────────────────────────────────────────────────
   The crest's bottom point: an ink diamond, a cut ring, an ink core. */
export const JEWEL_SIZE = 18;

function drawJewel(size: number, inset: number, ring: number) {
  const h = size / 2;
  const diamond = (o: number) =>
    `${polyline([
      [h, o],
      [size - o, h],
      [h, size - o],
      [o, h],
    ])}Z`;
  return (
    diamond(0) +
    diamond(inset * Math.SQRT2) +
    diamond((inset + ring) * Math.SQRT2)
  );
}

export const JEWEL_PATH = drawJewel(JEWEL_SIZE, MARK_STROKE, MARK_STROKE);
