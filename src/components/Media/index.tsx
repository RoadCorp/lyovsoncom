import type React from "react";
import type { CSSProperties } from "react";
import { Fragment } from "react";
import { cn } from "@/lib/utils";
import type { ResolvedMediaFit } from "./fit";
import { resolveMediaFit } from "./fit";
import { ImageMedia } from "./ImageMedia";
import type { Props } from "./types";
import { VideoMedia } from "./VideoMedia";

const RATIO_DIGITS = 4;

function shapeOf({ base, g2 }: ResolvedMediaFit) {
  if (base.shapedRatio === null) {
    return;
  }
  return g2 && g2.shapedRatio === null ? "base" : "all";
}

/**
 * The frame's attributes for the fit rule (`fit.ts`, styled in cards.css):
 * whether the picture fills it or sits whole on its mat at each width, the
 * frame's own shape where it takes the picture's, and the picture's ratio
 * and focal point.
 */
function frameAttributes(
  fit: ResolvedMediaFit,
  logo: boolean | undefined,
  naturalWidth: number | null
) {
  const style: Record<string, string> = {
    "--media-focus": fit.focus,
  };
  if (fit.ratio !== null) {
    style["--media-ratio"] = fit.ratio.toFixed(RATIO_DIGITS);
  }
  if (fit.base.shapedRatio !== null) {
    style["--media-frame-ratio"] = fit.base.shapedRatio.toFixed(RATIO_DIGITS);
  }
  if (!logo && naturalWidth && naturalWidth > 0) {
    style["--media-natural-width"] = `${naturalWidth}px`;
  }
  return {
    "data-fit": logo ? "mat" : fit.base.fit,
    "data-fit-g2": logo ? undefined : fit.g2?.fit,
    "data-ground": logo ? "logo" : undefined,
    "data-shape": shapeOf(fit),
    style: style as CSSProperties,
  };
}

export const Media: React.FC<Props> = (props) => {
  const {
    className,
    credit,
    fit: fitOverride,
    frame = "image",
    htmlElement = "div",
    logo,
    resource,
    src,
    subject = "picture",
  } = props;

  const isVideo =
    typeof resource === "object" && resource?.mimeType?.includes("video");
  const Tag = htmlElement ?? Fragment;
  const creditText =
    credit && typeof resource === "object" ? resource?.credit : null;
  const naturalWidth =
    typeof resource === "object" && typeof resource?.width === "number"
      ? resource.width
      : null;
  const resolvedFit = isVideo
    ? null
    : resolveMediaFit(
        typeof resource === "object" ? resource : src,
        frame,
        subject
      );
  const fit =
    resolvedFit && fitOverride
      ? {
          ...resolvedFit,
          base: { ...resolvedFit.base, fit: fitOverride },
          g2: resolvedFit.g2
            ? { ...resolvedFit.g2, fit: fitOverride }
            : resolvedFit.g2,
        }
      : resolvedFit;
  const mat =
    !logo && (fit?.base.fit === "mat" || fit?.g2?.fit === "mat") === true;

  return (
    <Tag
      {...(htmlElement === null
        ? {}
        : {
            className: cn("contents", className),
            ...(fit ? frameAttributes(fit, logo, naturalWidth) : {}),
          })}
    >
      {isVideo ? (
        <VideoMedia {...props} />
      ) : (
        <ImageMedia {...props} mat={mat} />
      )}
      {creditText ? (
        <span className="text-label bg-scrim text-scrim-foreground pointer-events-none absolute inset-x-0 bottom-0 line-clamp-2 px-2 py-1 font-sans">
          {creditText}
        </span>
      ) : null}
    </Tag>
  );
};
