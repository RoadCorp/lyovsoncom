import type React from "react";
import { Fragment } from "react";
import { cn } from "@/lib/utils";
import { ImageMedia } from "./ImageMedia";
import type { Props } from "./types";
import { VideoMedia } from "./VideoMedia";

export const Media: React.FC<Props> = (props) => {
  const { className, credit, htmlElement = "div", resource } = props;

  const isVideo =
    typeof resource === "object" && resource?.mimeType?.includes("video");
  const Tag = htmlElement ?? Fragment;
  const creditText =
    credit && typeof resource === "object" ? resource?.credit : null;

  return (
    <Tag
      {...(htmlElement === null
        ? {}
        : {
            className: cn("contents", className),
          })}
    >
      {isVideo ? <VideoMedia {...props} /> : <ImageMedia {...props} />}
      {creditText ? (
        <span className="text-label bg-scrim text-scrim-foreground pointer-events-none absolute inset-x-0 bottom-0 line-clamp-2 px-2 py-1 font-sans">
          {creditText}
        </span>
      ) : null}
    </Tag>
  );
};
