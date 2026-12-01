/**
 * Geometry for the crest frame's corner knots and the headpiece braid.
 * Kept apart from the small marks so client components that use a lozenge
 * don't carry the knot's construction.
 */
import type { Point } from "./geometry";
import { MARK_STROKE, polyline } from "./geometry";

/* ── Corner knot ─────────────────────────────────────────────────────────
   The crest's top corners: a solid spandrel filling the corner, its inner
   edge a shallow concave arc, with a triquetra and ring cut out of it.
   The triquetra is three arcs of radius R about the corners of a small
   triangle (the classic three vesicae); the ring crosses each arc twice.
   The nine crossings alternate over and under along each strand, as in the
   crest; an over-crossing is drawn by restoring ink either side of the
   upper strand's cut. */
export const KNOT_SIZE = 56;
/** Outer corner radius, matching the card's (--radius-xl). */
const KNOT_CORNER_RADIUS = 16;
const KNOT_EDGE_RADIUS = 4 * KNOT_SIZE;
const KNOT_CENTRE = 0.285 * KNOT_SIZE;
const KNOT_RADIUS = 0.235 * KNOT_SIZE;
const KNOT_RING = 0.115 * KNOT_SIZE;
/** Ink kept either side of an over-strand's cut at a crossing. */
const KNOT_CROSSING_INK = 1.25;
/** Lobes point into the corner and (nearly) along both edges. */
const KNOT_LOBES = [225, 345, 105] as const;

export const SPANDREL_PATH = `M0 ${KNOT_CORNER_RADIUS}A${KNOT_CORNER_RADIUS} ${KNOT_CORNER_RADIUS} 0 0 1 ${KNOT_CORNER_RADIUS} 0H${KNOT_SIZE}A${KNOT_EDGE_RADIUS} ${KNOT_EDGE_RADIUS} 0 0 0 0 ${KNOT_SIZE}Z`;

const TAU = 2 * Math.PI;
const unit = (degrees: number): Point => [
  Math.cos((degrees * Math.PI) / 180),
  Math.sin((degrees * Math.PI) / 180),
];
const offset = (from: Point, direction: Point, length: number): Point => [
  from[0] + direction[0] * length,
  from[1] + direction[1] * length,
];
const angle = (centre: Point, p: Point) =>
  Math.atan2(p[1] - centre[1], p[0] - centre[0]);
const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function sampleArc(
  centre: Point,
  radius: number,
  start: number,
  span: number,
  steps: number
) {
  const points: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = start + (span * i) / steps;
    points.push([
      centre[0] + radius * Math.cos(a),
      centre[1] + radius * Math.sin(a),
    ]);
  }
  return points;
}

/** The arc of a circle between two points that passes nearest `via`. */
function arcThrough(
  centre: Point,
  radius: number,
  from: Point,
  to: Point,
  via: Point
) {
  const start = angle(centre, from);
  let span = angle(centre, to) - start;
  while (span <= 0) {
    span += TAU;
  }
  const middle = (s: number): Point => [
    centre[0] + radius * Math.cos(start + s / 2),
    centre[1] + radius * Math.sin(start + s / 2),
  ];
  if (distance(middle(span - TAU), via) < distance(middle(span), via)) {
    span -= TAU;
  }
  return sampleArc(centre, radius, start, span, 200);
}

interface Strand {
  closed: boolean;
  points: Point[];
}

interface Crossing {
  /** Index of the strand that passes over. */
  over: number;
  /** Position along the over strand, in point indices. */
  overAt: number;
  point: Point;
}

function segmentHit(p: Point, q: Point, s: Point, t: Point) {
  const d = (q[0] - p[0]) * (t[1] - s[1]) - (q[1] - p[1]) * (t[0] - s[0]);
  if (Math.abs(d) < 1e-12) {
    return null;
  }
  const u = ((s[0] - p[0]) * (t[1] - s[1]) - (s[1] - p[1]) * (t[0] - s[0])) / d;
  const v = ((s[0] - p[0]) * (q[1] - p[1]) - (s[1] - p[1]) * (q[0] - p[0])) / d;
  return u >= 0 && u < 1 && v >= 0 && v < 1 ? [u, v] : null;
}

interface Passage {
  at: number;
  crossing: number;
  /** Order along the whole closed curve the strand belongs to. */
  order: number;
  strand: number;
}

function findCrossings(strands: Strand[]) {
  const found: {
    at: [number, number];
    point: Point;
    strands: [number, number];
  }[] = [];
  for (let a = 0; a < strands.length; a++) {
    for (let b = a + 1; b < strands.length; b++) {
      const pa = strands[a].points;
      const pb = strands[b].points;
      for (let i = 0; i < pa.length - 1; i++) {
        for (let j = 0; j < pb.length - 1; j++) {
          const hit = segmentHit(pa[i], pa[i + 1], pb[j], pb[j + 1]);
          if (!hit) {
            continue;
          }
          const p: Point = [
            pa[i][0] + hit[0] * (pa[i + 1][0] - pa[i][0]),
            pa[i][1] + hit[0] * (pa[i + 1][1] - pa[i][1]),
          ];
          if (!found.some((c) => distance(c.point, p) < 0.5)) {
            found.push({
              at: [i + hit[0], j + hit[1]],
              point: p,
              strands: [a, b],
            });
          }
        }
      }
    }
  }
  return found;
}

/**
 * Over and under alternate along every closed curve; the two passages of
 * a crossing are opposite. Propagated from the first passage.
 */
function weave(
  strands: Strand[],
  curveOf: (strand: number) => { curve: number; order: number }
): Crossing[] {
  const found = findCrossings(strands);
  const passages: Passage[] = found.flatMap((c, crossing) =>
    c.strands.map((strand, side) => {
      const { curve, order } = curveOf(strand);
      return {
        at: c.at[side],
        crossing,
        order: curve * 1e6 + order * 1e4 + c.at[side],
        strand,
      };
    })
  );
  const curves = new Map<number, Passage[]>();
  for (const p of passages) {
    const curve = Math.floor(p.order / 1e6);
    curves.set(curve, [...(curves.get(curve) ?? []), p]);
  }
  for (const list of curves.values()) {
    list.sort((m, n) => m.order - n.order);
  }

  const over = new Map<Passage, boolean>();
  const queue: Passage[] = [];
  const assign = (p: Passage, value: boolean) => {
    const known = over.get(p);
    if (known === undefined) {
      over.set(p, value);
      queue.push(p);
    } else if (known !== value) {
      throw new Error("The knot cannot alternate over and under.");
    }
  };
  if (passages.length > 0) {
    assign(passages[0], true);
  }
  while (queue.length > 0) {
    const p = queue.shift() as Passage;
    const value = over.get(p) as boolean;
    const partner = passages.find(
      (o) => o.crossing === p.crossing && o !== p
    ) as Passage;
    assign(partner, !value);
    const list = curves.get(Math.floor(p.order / 1e6)) as Passage[];
    const k = list.indexOf(p);
    assign(list[(k + 1) % list.length], !value);
    assign(list[(k - 1 + list.length) % list.length], !value);
  }

  return found.map((c, crossing) => {
    const top = passages.find(
      (p) => p.crossing === crossing && over.get(p)
    ) as Passage;
    return { over: top.strand, overAt: top.at, point: c.point };
  });
}

function drawKnot() {
  const centre: Point = [KNOT_CENTRE, KNOT_CENTRE];
  const d = KNOT_RADIUS / Math.sqrt(3);
  // Each lobe's tip; the circle opposite a lobe runs between the other two.
  const tips = KNOT_LOBES.map((lobe) =>
    offset(centre, unit(lobe), (2 / Math.sqrt(3)) * KNOT_RADIUS)
  );
  const arcs = KNOT_LOBES.map((lobe, k) =>
    arcThrough(
      offset(centre, unit(lobe + 180), d),
      KNOT_RADIUS,
      tips[(k + 1) % 3],
      tips[(k + 2) % 3],
      centre
    )
  );
  // Chain the arcs into the closed triquetra: tip 1 → 2 → 0 → 1.
  const triquetra = [arcs[0], arcs[1], arcs[2]];
  const ring = sampleArc(centre, KNOT_RING, 0, TAU, 240);
  const strands: Strand[] = [
    ...triquetra.map((points) => ({ closed: false, points })),
    { closed: true, points: ring },
  ];
  const crossings = weave(strands, (strand) =>
    strand < 3 ? { curve: 0, order: strand } : { curve: 1, order: 0 }
  );

  const reach = MARK_STROKE / 2 + KNOT_CROSSING_INK + 0.8;
  const overPaths = crossings.map(({ over, overAt, point: at }) => {
    const points = strands[over].points;
    const near: Point[] = [];
    for (let k = Math.round(overAt) - 30; k <= Math.round(overAt) + 30; k++) {
      const p = points[(k + points.length) % points.length];
      if (distance(p, at) <= reach) {
        near.push(p);
      }
    }
    return polyline(near);
  });

  return {
    crossings: crossings.length,
    over: overPaths.join(""),
    strands: `${triquetra.map((points) => polyline(points)).join("")}${polyline(ring)}Z`,
  };
}

let knot: ReturnType<typeof drawKnot> | undefined;

/**
 * The knot's cut lines (`strands`, stroked at MARK_STROKE) and the short
 * runs of the upper strand at each crossing (`over`). Drawn once, on first
 * use.
 */
export function knotPaths() {
  knot ??= drawKnot();
  return knot;
}
export const KNOT_CROSSING_STROKE = MARK_STROKE + 2 * KNOT_CROSSING_INK;

/* ── Braid ───────────────────────────────────────────────────────────────
   The crest's two-strand braid, cut out of a solid bar: two sine strands in
   counter-phase, crossing twice a period, over and under in turn. */
export const BRAID_HEIGHT = 10;
export const BRAID_PERIOD = 18;
const BRAID_AMPLITUDE = 1.6;
const BRAID_CROSSING_INK = 1;

function braidStrand(phase: 1 | -1, from: number, to: number) {
  const points: Point[] = [];
  for (let x = from; x <= to + 1e-9; x += 0.5) {
    points.push([
      x,
      BRAID_HEIGHT / 2 +
        phase * BRAID_AMPLITUDE * Math.sin((TAU * x) / BRAID_PERIOD),
    ]);
  }
  return polyline(points);
}

const BRAID_REACH = MARK_STROKE / 2 + BRAID_CROSSING_INK + 1;

/** One period: both strands, wide enough to tile without seams. */
export const BRAID_STRANDS_PATH =
  braidStrand(1, -1, BRAID_PERIOD + 1) + braidStrand(-1, -1, BRAID_PERIOD + 1);
/** Strand A passes over at x = 0 (and its repeat), strand B at half period. */
export const BRAID_OVER_PATH = [
  braidStrand(1, -BRAID_REACH, BRAID_REACH),
  braidStrand(1, BRAID_PERIOD - BRAID_REACH, BRAID_PERIOD + BRAID_REACH),
  braidStrand(
    -1,
    BRAID_PERIOD / 2 - BRAID_REACH,
    BRAID_PERIOD / 2 + BRAID_REACH
  ),
].join("");
export const BRAID_CROSSING_STROKE = MARK_STROKE + 2 * BRAID_CROSSING_INK;
