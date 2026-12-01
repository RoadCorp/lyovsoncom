import { useId } from "react";
import {
  CLASP_PATH,
  CLASP_SIZE,
  JEWEL_PATH,
  JEWEL_SIZE,
  MARK_STROKE,
} from "./geometry";
import {
  BRAID_CROSSING_STROKE,
  BRAID_HEIGHT,
  BRAID_OVER_PATH,
  BRAID_PERIOD,
  BRAID_STRANDS_PATH,
  KNOT_CROSSING_STROKE,
  KNOT_SIZE,
  knotPaths,
  SPANDREL_PATH,
} from "./knot-geometry";

/** A crest corner: the triquetra and ring cut from a solid spandrel. */
function CornerKnot({ end = false }: { end?: boolean }) {
  const mask = useId();
  const knot = knotPaths();
  return (
    <svg
      aria-hidden="true"
      className={end ? "crest-knot crest-knot--end" : "crest-knot"}
      focusable="false"
      height={KNOT_SIZE}
      viewBox={`0 0 ${KNOT_SIZE} ${KNOT_SIZE}`}
      width={KNOT_SIZE}
    >
      <mask
        height={KNOT_SIZE}
        id={mask}
        maskUnits="userSpaceOnUse"
        width={KNOT_SIZE}
        x="0"
        y="0"
      >
        <path d={SPANDREL_PATH} fill="#fff" />
        <g fill="none" strokeLinejoin="round">
          <path d={knot.strands} stroke="#000" strokeWidth={MARK_STROKE} />
          <path
            d={knot.over}
            stroke="#fff"
            strokeWidth={KNOT_CROSSING_STROKE}
          />
          <path d={knot.over} stroke="#000" strokeWidth={MARK_STROKE} />
        </g>
      </mask>
      <path d={SPANDREL_PATH} fill="currentColor" mask={`url(#${mask})`} />
    </svg>
  );
}

/* The clasp sits on the bar's centre line and the bar breaks around it,
   a mark stroke clear of it. */
const CLASP_HALF = CLASP_SIZE / 2;
const HEADPIECE_HEIGHT = CLASP_SIZE;
const BAR_TOP = CLASP_HALF - BRAID_HEIGHT / 2;
const NOTCH_HALF = CLASP_HALF + MARK_STROKE * Math.SQRT2;
const NOTCH_PATH = `M0 ${-NOTCH_HALF}L${NOTCH_HALF} 0L0 ${NOTCH_HALF}L${-NOTCH_HALF} 0Z`;

/**
 * Tier 1: the crest's top edge. A solid bar with the two-strand braid cut
 * out of it, broken at the centre by the gilt eternity clasp. Runs between
 * the corner knots, into which the braid disappears.
 */
function Headpiece() {
  const id = useId();
  const braid = `${id}-braid`;
  const mask = `${id}-mask`;
  const notch = `${id}-notch`;
  const clasp = `${id}-clasp`;
  return (
    <svg
      aria-hidden="true"
      className="crest-headpiece"
      focusable="false"
      height={HEADPIECE_HEIGHT}
      width="100%"
    >
      <defs>
        <pattern
          height={BRAID_HEIGHT}
          id={braid}
          patternUnits="userSpaceOnUse"
          width={BRAID_PERIOD}
          y={BAR_TOP}
        >
          <g fill="none">
            <path
              d={BRAID_STRANDS_PATH}
              stroke="#000"
              strokeWidth={MARK_STROKE}
            />
            <path
              d={BRAID_OVER_PATH}
              stroke="#fff"
              strokeWidth={BRAID_CROSSING_STROKE}
            />
            <path d={BRAID_OVER_PATH} stroke="#000" strokeWidth={MARK_STROKE} />
          </g>
        </pattern>
        <path d={NOTCH_PATH} id={notch} />
        <path
          d={CLASP_PATH}
          fillRule="evenodd"
          id={clasp}
          transform={`translate(${-CLASP_HALF} ${-CLASP_HALF})`}
        />
        <mask id={mask} maskUnits="userSpaceOnUse">
          <rect fill="#fff" height={BRAID_HEIGHT} width="100%" y={BAR_TOP} />
          <rect
            fill={`url(#${braid})`}
            height={BRAID_HEIGHT}
            width="100%"
            y={BAR_TOP}
          />
          <use fill="#000" href={`#${notch}`} x="50%" y={CLASP_HALF} />
        </mask>
      </defs>
      <rect
        className="ornament-ink"
        fill="currentColor"
        height={BRAID_HEIGHT}
        mask={`url(#${mask})`}
        width="100%"
        y={BAR_TOP}
      />
      <use
        className="ornament-gilt"
        fill="currentColor"
        href={`#${clasp}`}
        x="50%"
        y={CLASP_HALF}
      />
    </svg>
  );
}

/**
 * The crest's frame on a page's main card (`GridCard crest`): the card's
 * border becomes the crest's frame in ink, its top edge the braided bar
 * broken by the gilt clasp (tier 1, the headpiece), running into a
 * triquetra knot at each top corner, with a gilt jewel breaking it at the
 * bottom point.
 */
export function CrestFrame() {
  return (
    <div aria-hidden="true" className="crest-frame">
      <CornerKnot />
      <CornerKnot end />
      <Headpiece />
      <svg
        aria-hidden="true"
        className="crest-jewel ornament-gilt"
        focusable="false"
        height={JEWEL_SIZE}
        viewBox={`0 0 ${JEWEL_SIZE} ${JEWEL_SIZE}`}
        width={JEWEL_SIZE}
      >
        <path d={JEWEL_PATH} fill="currentColor" fillRule="evenodd" />
      </svg>
    </div>
  );
}
