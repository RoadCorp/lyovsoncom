"use client";

import Image from "next/image";
import type React from "react";
import { useLayoutEffect, useState } from "react";
import { EternityKnot } from "@/components/ornaments";
import { normalizeAspectRatio } from "@/utilities/aspect-ratio";

const PlayButton = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
  >
    <div className="relative">
      <div className="media-play-button">
        <div className="media-play-icon" />
      </div>
      <div className="media-play-halo absolute inset-0 rounded-full" />
    </div>
  </div>
);

interface YouTubePlayerProps {
  aspectRatio?: string;
  title?: string;
  videoId: string;
}

// Not every video has a max-resolution thumbnail; every one has hqdefault.
// Load directly from YouTube's thumbnail CDN (i.ytimg.com) so posters never
// depend on the image optimizer quota, and fall back to a house plate if all
// posters fail.
const THUMBNAIL_VARIANTS = ["maxresdefault", "hqdefault"] as const;
// YouTube returns a 120×90 grey placeholder when maxresdefault is absent.
const YOUTUBE_PLACEHOLDER_WIDTH = 120;

export const YouTubePlayer: React.FC<YouTubePlayerProps> = ({
  videoId,
  aspectRatio = "16:9",
  title,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  // Next keeps visited pages alive but hidden; unload the player when this
  // page is hidden so the video stops.
  useLayoutEffect(() => () => setIsLoaded(false), []);
  const [thumbnailIndex, setThumbnailIndex] = useState(0);
  const normalizedAspectRatio = normalizeAspectRatio(aspectRatio || "16:9");
  const variant = THUMBNAIL_VARIANTS[thumbnailIndex];
  const posterFailed = !variant;
  const thumbnailUrl = variant
    ? `https://i.ytimg.com/vi/${videoId}/${variant}.jpg`
    : null;
  const advancePoster = () =>
    setThumbnailIndex((current) =>
      current < THUMBNAIL_VARIANTS.length ? current + 1 : current
    );
  const buttonLabel = title ? `Play video: ${title}` : "Play video";

  return (
    <div
      className="media-frame relative w-full overflow-hidden rounded-lg"
      style={{ aspectRatio: normalizedAspectRatio }}
    >
      {isLoaded ? (
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full rounded-lg"
          // The player needs scripts and its own origin; popups let "Watch on
          // YouTube" open, and orientation lock turns phones landscape in
          // fullscreen. Nothing else from the embed reaches this page.
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox allow-orientation-lock"
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title || "YouTube video player"}
        />
      ) : (
        <button
          aria-label={buttonLabel}
          className="group relative block h-full w-full cursor-pointer"
          onClick={() => setIsLoaded(true)}
          type="button"
        >
          {posterFailed || !thumbnailUrl ? (
            <div className="surface-plate relative flex h-full w-full flex-col items-center justify-center gap-3 px-6 py-8 text-center">
              <div className="media-fallback-frame" />
              <EternityKnot className="ornament-gilt" />
              <span className="card-eyebrow type-eyebrow">YouTube</span>
              <span className="tone-heading max-w-[34ch] font-serif text-lg font-semibold text-balance">
                {title || "Watch on YouTube"}
              </span>
              <div className="relative mt-1">
                <div className="media-play-button">
                  <div className="media-play-icon" />
                </div>
                <div className="media-play-halo absolute inset-0 rounded-full" />
              </div>
            </div>
          ) : (
            <>
              <div className="media-overlay absolute inset-0 z-10" />

              {/* Poster thumbnail from YouTube's CDN */}
              <div className="absolute inset-0">
                <Image
                  alt=""
                  className="object-cover"
                  fill
                  loading="lazy"
                  onError={advancePoster}
                  onLoad={(event) => {
                    if (
                      thumbnailIndex === 0 &&
                      event.currentTarget.naturalWidth <=
                        YOUTUBE_PLACEHOLDER_WIDTH
                    ) {
                      advancePoster();
                    }
                  }}
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1200px"
                  src={thumbnailUrl}
                  unoptimized
                />
              </div>

              {/* Play button */}
              <PlayButton />
            </>
          )}
        </button>
      )}
    </div>
  );
};
