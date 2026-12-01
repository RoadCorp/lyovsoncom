"use client";

import { useEffect } from "react";

const FAILED = "data-failed";

function frameOf(target: EventTarget | null) {
  return target instanceof HTMLImageElement &&
    target.classList.contains("media-image")
    ? target.closest(".media-frame")
    : null;
}

/**
 * Marks a media frame whose picture failed to load (an image optimizer
 * rate limit, a deleted blob), so cards.css can set the frame as a plate
 * with the crest instead of the browser's broken-image icon on a blurred
 * mat. One capture listener for the page: `error` and `load` don't bubble.
 * Pictures that failed before hydration are found on mount; a later load
 * in a frame React reuses on navigation clears the mark.
 */
export function MediaFailureWatch() {
  useEffect(() => {
    for (const image of document.querySelectorAll<HTMLImageElement>(
      ".media-frame .media-image"
    )) {
      // A finished image with no width may be broken, or an SVG with no
      // size of its own; decoding tells them apart.
      if (image.complete && image.currentSrc && image.naturalWidth === 0) {
        image.decode().catch(() => {
          frameOf(image)?.setAttribute(FAILED, "");
        });
      }
    }
    const onError = (event: Event) => {
      frameOf(event.target)?.setAttribute(FAILED, "");
    };
    const onLoad = (event: Event) => {
      frameOf(event.target)?.removeAttribute(FAILED);
    };
    document.addEventListener("error", onError, true);
    document.addEventListener("load", onLoad, true);
    return () => {
      document.removeEventListener("error", onError, true);
      document.removeEventListener("load", onLoad, true);
    };
  }, []);

  return null;
}
