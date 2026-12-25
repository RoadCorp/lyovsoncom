import sharp from "sharp";
import { resolveMediaFit } from "@/components/Media/fit";
import { getPayloadClient } from "@/utilities/payload-client";
import { absoluteUrl } from "@/utilities/routes";

const MEDIA_ID = /^\d+$/u;
const JPEG_QUALITY = 84;
/** Twice the 2.3 s that the library's largest file takes from cold. */
const FETCH_TIMEOUT_MS = 5000;

export interface OgPicture {
  /** The editor's focal point, as an `object-position`. */
  focus: string;
  src: string;
}

/**
 * The page's picture for its share card, as a JPEG data URI: Satori reads
 * neither WebP nor AVIF, and originals run to several megabytes. The card
 * takes a media id, never a URL, so it can only show what the site publishes.
 */
export async function loadOgPicture(
  id: string,
  size: number
): Promise<OgPicture | null> {
  if (!MEDIA_ID.test(id)) {
    return null;
  }

  const payload = await getPayloadClient();
  try {
    const media = await payload.findByID({
      collection: "media",
      depth: 0,
      disableErrors: true,
      id: Number(id),
      overrideAccess: false,
    });
    if (!(media?.url && media.mimeType?.startsWith("image/"))) {
      return null;
    }

    const response = await fetch(absoluteUrl(media.url), {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`The file answered ${response.status}`);
    }
    const jpeg = await sharp(await response.arrayBuffer())
      .rotate()
      .resize({ fit: "outside", height: size, width: size })
      .flatten({ background: "white" })
      .jpeg({ quality: JPEG_QUALITY })
      .toBuffer();

    return {
      focus: resolveMediaFit(media, 1).focus,
      src: `data:image/jpeg;base64,${jpeg.toString("base64")}`,
    };
  } catch (error) {
    // The card still says what the page is without its picture.
    payload.logger.error({
      err: error,
      msg: `Share card: media ${id} failed to load`,
    });
    return null;
  }
}
