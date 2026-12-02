import type { StaticImageData } from "next/image";
import type { ElementType, Ref } from "react";

import type { Media as MediaType } from "@/payload-types";
import type { MediaFit, MediaFrame, MediaSubject } from "./fit";

export interface Props {
  alt?: string;
  className?: string;
  /** Overlay the resource's licence credit on the image. */
  credit?: boolean;
  fill?: boolean; // for NextImage only
  /** Override the fit rule (e.g. `"fill"` for compact square rail thumbnails). */
  fit?: MediaFit;
  /**
   * The frame's shape (`MEDIA_FRAMES`), from which the fit rule decides
   * whether the picture fills it or sits whole on its own mat. The
   * picture's own shape when left out.
   */
  frame?: MediaFrame;
  htmlElement?: ElementType | null;
  imgClassName?: string;
  loading?: "lazy" | "eager"; // for NextImage only
  /** A logo made for a white ground: always whole, on the logo mat. */
  logo?: boolean;
  onClick?: () => void;
  onLoad?: () => void;
  pictureClassName?: string;
  priority?: boolean; // for NextImage only
  ref?: Ref<HTMLImageElement | HTMLVideoElement | null>;
  resource?: MediaType | string | number; // for Payload media
  size?: string; // for NextImage only
  src?: StaticImageData; // for static media
  /**
   * What the image depicts (`FILL_CROP_LIMITS`): a `"picture"` (default:
   * photo, illustration, portrait) takes an editorial crop at the focal
   * point up to 45%; an `"object"` (cover, poster, screenshot) stays whole
   * past 12%.
   */
  subject?: MediaSubject;
  videoClassName?: string;
}
