import type { StaticImageData } from "next/image";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import RichText from "@/components/RichText";
import { cn } from "@/lib/utils";
import type { MediaBlock as MediaBlockProps } from "@/payload-types";
import { captionWithText } from "@/utilities/extract-lexical-text";

type Props = MediaBlockProps & {
  breakout?: boolean;
  captionClassName?: string;
  className?: string;
  enableGutter?: boolean;
  imgClassName?: string;
  staticImage?: StaticImageData;
  disableInnerContainer?: boolean;
};

export function MediaBlock(props: Props) {
  const { captionClassName, className, imgClassName, media, staticImage } =
    props;

  let caption: {
    root: {
      type: string;
      children: unknown[];
    };
  } | null = null;
  if (media && typeof media === "object") {
    caption = captionWithText(media.caption);
  }
  const hasCaption = Boolean(caption);

  return (
    <figure
      className={cn(
        "surface-block content-block flex flex-col overflow-hidden",
        className
      )}
    >
      <div className={cn(hasCaption ? "p-3" : "p-0")}>
        <Media
          className="media-frame flex h-full items-center justify-center"
          credit={true}
          frame={MEDIA_FRAMES.image}
          imgClassName={cn(hasCaption && "rounded-lg", imgClassName)}
          pictureClassName="mt-0 mb-0"
          resource={media}
          src={staticImage}
        />
      </div>
      {caption && (
        <figcaption className="surface-caption sm:px-5 sm:py-3" dir="auto">
          <RichText
            className={cn("surface-caption-text", captionClassName)}
            content={caption}
            enableGutter={false}
            enableProse={false}
          />
        </figcaption>
      )}
    </figure>
  );
}
