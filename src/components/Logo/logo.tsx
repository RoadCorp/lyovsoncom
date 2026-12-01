import clsx from "clsx";
import { getImageProps } from "next/image";
import type { CSSProperties } from "react";

interface Props {
  className?: string;
}

const CREST_SIZE = 150;

// The crest is drawn as a mask filled with --crest-ink (burgundy-black by
// day, ivory by night), so it takes the palette's own ink in both themes,
// high contrast and forced colours, from one image and with no theme flash.
// The mask is the image optimizer's 2x rendition at the crest's size.
export const Logo = ({ className }: Props) => {
  const { src } = getImageProps({
    alt: "",
    height: CREST_SIZE,
    src: "/crest-dark-simple.webp",
    width: CREST_SIZE,
  }).props;

  return (
    <span
      aria-label="Lyóvson.com crest"
      className={clsx(
        "crest-mark relative block h-[150px] w-[150px]",
        className
      )}
      role="img"
      style={{ "--crest-mask": `url("${src}")` } as CSSProperties}
    />
  );
};
