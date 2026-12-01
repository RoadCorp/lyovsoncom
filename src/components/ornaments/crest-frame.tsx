import type { CSSProperties } from "react";
import { useId } from "react";
import {
  CLASP_PATH,
  CLASP_SIZE,
  JEWEL_PATH,
  JEWEL_SIZE,
  MARK_STROKE,
} from "./geometry";
import {
  CORNER_BLOCK_PATH,
  KNOT_CROSSING_STROKE,
  KNOT_SIZE,
  knotPaths,
  TURN_BAND_PATH,
  TURN_CROSSING_STROKE,
  TURN_SIZE,
  turnPaths,
} from "./knot-geometry";

/** A crest corner: the triquetra and ring cut from the frame's corner block. */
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
        <path d={CORNER_BLOCK_PATH} fill="#fff" />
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
      <path d={CORNER_BLOCK_PATH} fill="currentColor" mask={`url(#${mask})`} />
    </svg>
  );
}

/** A bottom corner: the band turning on the card's radius, braid and all. */
function CornerTurn({ end = false }: { end?: boolean }) {
  const mask = useId();
  const turn = turnPaths();
  return (
    <svg
      aria-hidden="true"
      className={end ? "crest-turn crest-turn--end" : "crest-turn"}
      focusable="false"
      height={TURN_SIZE}
      viewBox={`0 0 ${TURN_SIZE} ${TURN_SIZE}`}
      width={TURN_SIZE}
    >
      <mask
        height={TURN_SIZE}
        id={mask}
        maskUnits="userSpaceOnUse"
        width={TURN_SIZE}
        x="0"
        y="0"
      >
        <path d={TURN_BAND_PATH} fill="#fff" />
        <g fill="none">
          <path d={turn.strands} stroke="#000" strokeWidth={MARK_STROKE} />
          <path
            d={turn.over}
            stroke="#fff"
            strokeWidth={TURN_CROSSING_STROKE}
          />
          <path d={turn.over} stroke="#000" strokeWidth={MARK_STROKE} />
        </g>
      </mask>
      <path d={TURN_BAND_PATH} fill="currentColor" mask={`url(#${mask})`} />
    </svg>
  );
}

/* The clasp and jewel sizes, for the band's breaks around them. */
const FRAME_STYLE = {
  "--crest-clasp": `${CLASP_SIZE}px`,
  "--crest-jewel": `${JEWEL_SIZE}px`,
} as CSSProperties;

/**
 * The crest's frame on a page's main card (`GridCard crest`): one braided
 * ink band of constant width all round, as the crest's, with a triquetra
 * knot set into each top corner and the braid carried round each bottom
 * corner where the band turns, broken at the top by
 * the gilt eternity clasp and at the bottom by the gilt jewel. The bands
 * are drawn in ornaments.css; the card's padding clears the band and the
 * corner blocks, so nothing sits on the content.
 */
export function CrestFrame() {
  return (
    <div aria-hidden="true" className="crest-frame" style={FRAME_STYLE}>
      <span className="crest-band crest-band--top" />
      <span className="crest-band crest-band--sides" />
      <span className="crest-band crest-band--bottom" />
      <CornerTurn />
      <CornerTurn end />
      <CornerKnot />
      <CornerKnot end />
      <svg
        aria-hidden="true"
        className="crest-clasp ornament-gilt"
        focusable="false"
        height={CLASP_SIZE}
        viewBox={`0 0 ${CLASP_SIZE} ${CLASP_SIZE}`}
        width={CLASP_SIZE}
      >
        <path d={CLASP_PATH} fill="currentColor" fillRule="evenodd" />
      </svg>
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
