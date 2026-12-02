import RichText from "@/components/RichText";
import { cn } from "@/lib/utils";
import type { YouTubeBlock as YouTubeBlockType } from "@/payload-types";
import {
  captionWithText,
  extractLexicalText,
} from "@/utilities/extract-lexical-text";
import { YouTubePlayer } from "./you-tube-player";

/**
 * YouTube Block - Optimized Facade Pattern Implementation
 *
 * Performance Optimizations:
 * - Uses facade pattern (click-to-load) to defer YouTube iframe loading
 * - Shows lightweight thumbnail image until user interaction
 * - Eliminates ~1.5 MB YouTube player JavaScript on initial page load
 * - Only loads iframe when user clicks play button
 * - Uses the site's solid-surface media treatment with a custom play overlay
 * - Supports flexible CSS aspect ratios (for example "16:9", "4:3", "1:1")
 *
 * Note: This implementation is equivalent to @next/third-parties/YouTubeEmbed
 * but includes custom styling and caption support specific to this design system.
 */

export function YouTubeBlock({
  videoId,
  aspectRatio = "16:9",
  ...block
}: YouTubeBlockType) {
  if (!videoId) {
    return null;
  }

  const caption = captionWithText(block.caption);
  const title = caption ? extractLexicalText(caption).trim() : "";
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <figure className="surface-block content-block flex flex-col overflow-hidden">
      <div className={cn("embed-screen", caption ? "p-3" : "p-0")}>
        <YouTubePlayer
          aspectRatio={aspectRatio || undefined}
          title={title || undefined}
          videoId={videoId}
        />
      </div>

      {caption && (
        <figcaption
          className="embed-screen surface-caption sm:px-5 sm:py-3"
          dir="auto"
        >
          <RichText
            className="surface-caption-text"
            content={caption}
            enableGutter={false}
            enableProse={false}
          />
        </figcaption>
      )}

      <div className="embed-print">
        <span className="embed-print-label">Video</span>
        <span className="embed-print-title">{title || "YouTube video"}</span>
        <a className="embed-print-url" href={watchUrl}>
          {watchUrl}
        </a>
      </div>
    </figure>
  );
}
