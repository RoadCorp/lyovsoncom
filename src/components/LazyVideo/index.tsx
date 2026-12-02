"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/utilities/use-prefers-reduced-motion";

interface LazyVideoProps {
  alt?: string;
  aspectRatio?: string;
  className?: string;
  mp4Src?: string;
  poster?: string;
  webmSrc?: string;
}

// Attach video sources near the viewport, pause when React hides the content
// and resume when it shows it again. A video whose sources all fail gets
// data-failed, so its container can hide it.

/**
 * A media fragment just past the start: without a poster, WebKit loads only
 * metadata and paints nothing until playback, which reduced motion or a
 * low-power device never starts. Asking for a time makes it decode the
 * first frame, so the frame shows instead of a blank box.
 */
export const FIRST_FRAME = "#t=0.001";
export const LazyVideo = ({
  mp4Src,
  webmSrc,
  poster,
  aspectRatio,
  className,
  alt = "Video content",
}: LazyVideoProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const frame = poster ? "" : FIRST_FRAME;
  // GIFs are short loops; with reduced motion, show the poster and controls.
  const reduceMotion = usePrefersReducedMotion();

  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setIsLoaded(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: "300px",
      }
    );

    observer.observe(videoElement);

    // Pausing clears the autoplay flag, so play again when React reveals it.
    if (videoElement.currentSrc && videoElement.autoplay) {
      videoElement.play().catch(() => undefined);
    }

    return () => {
      observer.disconnect();
      if (!videoElement.paused) {
        videoElement.pause();
      }
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (reduceMotion && video && !video.paused) {
      video.pause();
    }
  }, [reduceMotion]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    if (video.paused) {
      video.play().catch(() => undefined);
      setPaused(false);
    } else {
      video.pause();
      setPaused(true);
    }
  };

  return (
    <div className="relative w-full">
      <video
        aria-label={alt}
        autoPlay={!reduceMotion}
        className={cn(
          "media-frame h-auto w-full rounded-lg object-cover",
          className
        )}
        controls={reduceMotion}
        data-failed={failed || undefined}
        loop
        muted
        onPause={() => setPaused(true)}
        onPlay={() => setPaused(false)}
        playsInline
        poster={poster}
        // Load metadata when reduced motion is active or no poster exists so
        // Chromium renders a crisp paused frame without a buffering spinner.
        preload={reduceMotion || !poster ? "metadata" : "none"}
        ref={videoRef}
        style={{ aspectRatio }}
      >
        {isLoaded && (
          <>
            {webmSrc && (
              <source
                onError={mp4Src ? undefined : () => setFailed(true)}
                src={`${webmSrc}${frame}`}
                type="video/webm"
              />
            )}
            {mp4Src && (
              <source
                onError={() => setFailed(true)}
                src={`${mp4Src}${frame}`}
                type="video/mp4"
              />
            )}
          </>
        )}
      </video>
      {reduceMotion || failed ? null : (
        <button
          aria-label={paused ? `Play ${alt}` : `Pause ${alt}`}
          className="gif-pause-toggle surface-plate ui-interactive"
          onClick={togglePlayback}
          type="button"
        >
          {paused ? (
            <Play aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <Pause aria-hidden="true" className="h-3.5 w-3.5" />
          )}
        </button>
      )}
    </div>
  );
};
