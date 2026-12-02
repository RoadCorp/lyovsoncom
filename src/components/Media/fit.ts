/**
 * One rule for how every image sits in its frame, with two crop limits by
 * subject:
 *
 * - **Pictures** (`"picture"` — photographs, illustrations, portraits): fill
 *   the frame at the focal point when filling crops less than `0.45` of the
 *   image. The house shapes are 1:1 and 16:9; fitting 16:9 into a square (or
 *   1:1 into 16:9) loses 44% (`1 - 9/16`), which works as an editorial crop
 *   at the focal point, whereas ~2.4–2.5:1 wide banners in a square hero
 *   lose 58–61% and stay whole on their mat. Measured across the live post
 *   library, 0.45 leaves 0 of 15 archive cards matted and mats only the 6
 *   wide banners in square heroes.
 * - **Objects** (`"object"` — book, film, TV, game and album covers, posters,
 *   screenshots and logos): fill only when the crop stays under `0.12`,
 *   otherwise shown whole on a mat. Filling a frame loses the same share
 *   from both ends of one axis, so 12% is 6% from each edge — about the 5%
 *   per edge that the title-safe area of broadcast and print design keeps
 *   clear of anything that matters. Across the library a 1.12 album cover
 *   in a square loses 11% (fills), while a 0.81 cover (19%), a 2:3 book
 *   cover (33%) or a 16:10 homepage screenshot in a square (37.5%) would
 *   lose a title or wordmark (mat).
 *
 * Where the layout can flex, the frame takes the image's own shape instead,
 * so nothing is cropped and no mat is needed.
 */
export type MediaSubject = "picture" | "object";

export const FILL_CROP_LIMITS = {
  object: 0.12,
  picture: 0.45,
} as const satisfies Record<MediaSubject, number>;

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
  frameRatio: number,
  subject: MediaSubject = "picture"
): MediaFit {
  // Without dimensions (an external picture) there's nothing to measure,
  // so it is shown whole.
  if (imageRatio === null) {
    return "mat";
  }
  return cropFraction(imageRatio, frameRatio) < FILL_CROP_LIMITS[subject]
    ? "fill"
    : "mat";
}

function fitAt(
  shape: FrameShape,
  ratio: number | null,
  subject: MediaSubject
): FitAtBreakpoint {
  if (typeof shape === "number") {
    return { fit: chooseFit(ratio, shape, subject), shapedRatio: null };
  }
  if (ratio === null) {
    // A shaped frame needs the picture's shape; a square shows it whole.
    return { fit: "mat", shapedRatio: 1 };
  }
  const shapedRatio =
    shape === "image" ? ratio : Math.min(Math.max(ratio, shape.min), shape.max);
  return { fit: chooseFit(ratio, shapedRatio, subject), shapedRatio };
}

const FOCUS_DEFAULT = 50;

function percent(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(Math.max(value, 0), 100)
    : FOCUS_DEFAULT;
}

/** Catalog covers smaller than this stay matted so they never stretch across a 358px frame. */
const MIN_OBJECT_FILL_WIDTH = 220;

export function resolveMediaFit(
  media: MediaDimensions | null | undefined,
  frame: MediaFrame,
  subject: MediaSubject = "picture"
): ResolvedMediaFit {
  const ratio =
    media?.width && media.height && media.width > 0 && media.height > 0
      ? media.width / media.height
      : null;
  const responsive =
    typeof frame === "object" && "base" in frame ? frame : null;
  const smallObject =
    subject === "object" &&
    typeof media?.width === "number" &&
    media.width > 0 &&
    media.width < MIN_OBJECT_FILL_WIDTH;

  const base = smallObject
    ? { fit: "mat" as const, shapedRatio: null }
    : fitAt(
        responsive ? responsive.base : (frame as FrameShape),
        ratio,
        subject
      );
  let g2: FitAtBreakpoint | null = null;
  if (responsive) {
    g2 = smallObject
      ? { fit: "mat" as const, shapedRatio: null }
      : fitAt(responsive.g2, ratio, subject);
  }

  return {
    base,
    focus: `${percent(media?.focalX)}% ${percent(media?.focalY)}%`,
    g2,
    ratio,
  };
}

/**
 * The frames images sit in, by their measured width-to-height ratio
 * (grid.css): a captioned archive card's picture (1.54, the top two thirds
 * of a square card), a square row thumbnail (1), the lead spread's picture
 * (16:9 on a phone, 1.1 for the spread's left half from g2), a hero's media
 * panel (the image's own shape on a phone, clamped between a 0.6 portrait
 * cover and a 2:1 wide banner; square from g2), and an essay figure
 * (`"image"`, always its own shape). Paired with `FILL_CROP_LIMITS`,
 * pictures fill across cards and square frames until they reach banner
 * width, while objects stay whole whenever a frame would clip past 12%.
 */
export const MEDIA_FRAMES = {
  caption: 1.54,
  hero: { base: { max: 2, min: 0.6 }, g2: 1 },
  image: "image",
  lead: { base: 16 / 9, g2: 1.1 },
  thumbnail: 1,
} as const satisfies Record<string, MediaFrame>;
