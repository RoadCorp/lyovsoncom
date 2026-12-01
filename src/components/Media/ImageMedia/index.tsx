import type { StaticImageData } from "next/image";
import NextImage, { getImageProps } from "next/image";
import type React from "react";
import { cn } from "@/lib/utils";
import type { Props as MediaProps } from "../types";

const GRID_IMAGE_SIZES =
  "(min-width: 1260px) 816px, (min-width: 840px) 400px, 100vw";

export const ImageMedia: React.FC<MediaProps & { mat?: boolean }> = (props) => {
  const {
    alt: altFromProps,
    fill,
    imgClassName,
    mat,
    priority,
    resource,
    size: sizeFromProps,
    src: srcFromProps,
    loading: loadingFromProps,
    pictureClassName,
  } = props;

  let width: number | undefined;
  let height: number | undefined;
  let alt = altFromProps;
  let src: StaticImageData | string = srcFromProps || "";

  if (!src && resource && typeof resource === "object") {
    const {
      alt: altFromResource,
      height: fullHeight,
      url,
      width: fullWidth,
    } = resource;

    width = fullWidth || 0;
    height = fullHeight || 0;
    alt = altFromProps || altFromResource || "";

    src = url || "";
  }

  // Default sizes match the fixed grid matrix (1x1 and 2x1 surfaces).
  // Callers can still override with the `size` prop for special cases.
  const sizes = sizeFromProps || GRID_IMAGE_SIZES;
  const loading = priority ? "eager" : loadingFromProps || "lazy";
  const shared = {
    fill,
    height: fill ? undefined : height,
    loading,
    quality: 80,
    sizes,
    src,
    width: fill ? undefined : width,
  } as const;

  // The mat: the same picture again, blurred and dimmed behind it. Built
  // from the same props, so its src and srcset are the main image's and the
  // browser fetches the file once; it is never preloaded on its own. It
  // follows the picture in the document, so the picture's request (at its
  // fetch priority) starts first and the mat shares it.
  const backdrop = mat
    ? getImageProps({ ...shared, alt: "", fetchPriority: "auto" }).props
    : null;

  return (
    <picture
      className={cn(
        "media-picture col-span-1 col-start-1 row-span-1 row-start-1",
        pictureClassName
      )}
    >
      <NextImage
        {...shared}
        alt={alt || ""}
        className={cn("media-image", imgClassName)}
        fetchPriority={priority ? "high" : "auto"}
      />
      {backdrop ? (
        // biome-ignore lint/performance/noImgElement: a decorative copy of the NextImage before it, with its exact src and srcset.
        <img
          {...backdrop}
          alt=""
          aria-hidden="true"
          className="media-mat"
          height={backdrop.height}
          width={backdrop.width}
        />
      ) : null}
    </picture>
  );
};
