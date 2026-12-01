/**
 * One rule for how every picture sits in its frame.
 *
 * A picture fills its frame when filling crops less than
 * `FILL_CROP_LIMIT` of it; otherwise it is shown whole on a mat of its own
 * colours (a blurred, dimmed copy of itself). Where the layout can flex, the
 * frame takes the picture's own shape instead, so nothing is cropped and no
 * mat is needed.
 *
 * The limit: filling a frame loses the same share from both ends of one
 * axis, so 12% is 6% from each edge, about the 5% per edge that the title-
 * safe area of broadcast and print design keeps clear of anything that
 * matters. Across the library the near-misses sit either side of it: a
 * 1.12 album cover in a square frame loses 11% (fills), while a 0.81
 * portrait (19%) or a 3:2 photo in a square (33%) would lose a face or a
 * cover's title (mat).
 */
export const FILL_CROP_LIMIT = 0.12;

/**
 * A frame's shape: a fixed width-to-height ratio, the picture's own shape
 * (`"image"`), or the picture's own shape kept within a range (a phone hero
 * flexes its height, but not without limit).
 */
type FrameShape = number | "image" | { max: number; min: number };

/** One shape everywhere, or a phone shape and another from `g2` (840px). */
export type MediaFrame = FrameShape | { base: FrameShape; g2: FrameShape };

export type MediaFit = "fill" | "mat";

interface FitAtBreakpoint {
  fit: MediaFit;
  /** The frame's ratio when it takes the picture's shape, else null. */
  shapedRatio: number | null;
}

export interface ResolvedMediaFit {
  base: FitAtBreakpoint;
  /** The focal point as an `object-position`. */
  focus: string;
  g2: FitAtBreakpoint | null;
  /** The picture's own width-to-height ratio, null when unknown. */
  ratio: number | null;
}

interface MediaDimensions {
  focalX?: number | null;
  focalY?: number | null;
  height?: number | null;
  width?: number | null;
}

/** The share of the picture lost when it covers a frame of `frameRatio`. */
export function cropFraction(imageRatio: number, frameRatio: number): number {
  return 1 - Math.min(imageRatio / frameRatio, frameRatio / imageRatio);
}

export function chooseFit(
  imageRatio: number | null,
  frameRatio: number
): MediaFit {
  // Without dimensions (an external picture) there's nothing to measure,
  // so it is shown whole.
  if (imageRatio === null) {
    return "mat";
  }
  return cropFraction(imageRatio, frameRatio) < FILL_CROP_LIMIT
    ? "fill"
    : "mat";
}

function fitAt(shape: FrameShape, ratio: number | null): FitAtBreakpoint {
  if (typeof shape === "number") {
    return { fit: chooseFit(ratio, shape), shapedRatio: null };
  }
  if (ratio === null) {
    // A shaped frame needs the picture's shape; a square shows it whole.
    return { fit: "mat", shapedRatio: 1 };
  }
  const shapedRatio =
    shape === "image" ? ratio : Math.min(Math.max(ratio, shape.min), shape.max);
  return { fit: chooseFit(ratio, shapedRatio), shapedRatio };
}

const FOCUS_DEFAULT = 50;

function percent(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(Math.max(value, 0), 100)
    : FOCUS_DEFAULT;
}

export function resolveMediaFit(
  media: MediaDimensions | null | undefined,
  frame: MediaFrame
): ResolvedMediaFit {
  const ratio =
    media?.width && media.height && media.width > 0 && media.height > 0
      ? media.width / media.height
      : null;
  const responsive =
    typeof frame === "object" && "base" in frame ? frame : null;

  return {
    base: fitAt(responsive ? responsive.base : (frame as FrameShape), ratio),
    focus: `${percent(media?.focalX)}% ${percent(media?.focalY)}%`,
    g2: responsive ? fitAt(responsive.g2, ratio) : null,
    ratio,
  };
}

/**
 * The frames pictures sit in, by their measured width-to-height ratio
 * (grid.css): a captioned archive card's picture (the top two thirds of a
 * square card), a row thumbnail, the lead spread's picture (16:9 on a phone,
 * the spread's left half from g2), and a hero's media panel (the picture's
 * own shape on a phone, within a portrait book cover and a wide banner;
 * the hero's square panel from g2).
 */
export const MEDIA_FRAMES = {
  caption: 1.54,
  hero: { base: { max: 2, min: 0.6 }, g2: 1 },
  image: "image",
  lead: { base: 16 / 9, g2: 1.1 },
  thumbnail: 1,
} as const satisfies Record<string, MediaFrame>;
