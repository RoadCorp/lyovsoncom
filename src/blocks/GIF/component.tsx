import { LazyVideo } from "@/components/LazyVideo";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import RichText from "@/components/RichText";
import { cn } from "@/lib/utils";
import type { Media as MediaType } from "@/payload-types";
import { normalizeAspectRatio } from "@/utilities/aspect-ratio";
import { captionWithText } from "@/utilities/extract-lexical-text";
import type { GIFBlock as GIFBlockType } from "./types";

/**
 * GIF Block: a looping, muted video (or an animated GIF image) from Media,
 * or a GIPHY pick hotlinked from GIPHY with its attribution.
 * A block with nothing to show renders nothing, and a GIF that fails to load
 * hides its card.
 */
const GIPHY_MEDIA_HOST = /^(?:i|media\d*)\.giphy\.com$/u;

/** Hotlinked files play only from GIPHY's media hosts. */
function giphyMediaUrl(url: string | null | undefined) {
  if (!url) {
    return null;
  }
  try {
    const { hostname, protocol } = new URL(url);
    return protocol === "https:" && GIPHY_MEDIA_HOST.test(hostname)
      ? url
      : null;
  } catch {
    return null;
  }
}

function videoSources(props: GIFBlockType, media: MediaType | null) {
  if (!media) {
    return {
      mp4Src: giphyMediaUrl(props.mp4Url),
      webmSrc: giphyMediaUrl(props.webmUrl),
    };
  }
  return media.mimeType === "video/webm"
    ? { mp4Src: null, webmSrc: media.url }
    : { mp4Src: media.url, webmSrc: null };
}

export function GIFBlock(props: GIFBlockType) {
  const media = typeof props.media === "object" ? props.media : null;
  const poster = typeof props.poster === "object" ? props.poster : null;
  const giphyUrl =
    !media && props.sourceUrl?.startsWith("https://giphy.com/")
      ? props.sourceUrl
      : null;
  const caption = captionWithText(props.caption);
  const hasFooter = Boolean(caption || giphyUrl);
  const isImage = media?.mimeType?.startsWith("image/");
  const { mp4Src, webmSrc } = videoSources(props, media);

  if (!(isImage || mp4Src || webmSrc)) {
    return null;
  }

  return (
    <figure className="surface-block content-block flex flex-col overflow-hidden has-[video[data-failed]]:hidden">
      <div className={cn(hasFooter ? "p-3" : "p-0")}>
        <div className="media-frame overflow-hidden rounded-lg">
          {isImage ? (
            <Media
              className="block"
              frame={MEDIA_FRAMES.image}
              pictureClassName="mt-0 mb-0"
              resource={media ?? undefined}
            />
          ) : (
            <LazyVideo
              alt={media?.alt || props.alt || "Animated GIF"}
              aspectRatio={
                props.aspectRatio
                  ? normalizeAspectRatio(props.aspectRatio)
                  : undefined
              }
              mp4Src={mp4Src || undefined}
              poster={
                poster?.url || giphyMediaUrl(props.posterUrl) || undefined
              }
              webmSrc={webmSrc || undefined}
            />
          )}
        </div>
      </div>

      {hasFooter && (
        <figcaption
          className="surface-caption flex-col items-start gap-1 sm:px-5 sm:py-3"
          dir="auto"
        >
          {caption && (
            <RichText
              className="surface-caption-text"
              content={caption}
              enableGutter={false}
              enableProse={false}
            />
          )}
          {giphyUrl && (
            <a
              className="content-link text-sm"
              href={giphyUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              via GIPHY
            </a>
          )}
        </figcaption>
      )}
    </figure>
  );
}
