import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

interface Props {
  className?: string;
}

/**
 * The crest's mask: a static 300px cut of public/crest-dark-simple.webp (2x
 * the masthead's 150px), served as a plain file. Never the image optimizer:
 * when it rate-limits, a mask that fails to load paints nothing and the
 * masthead loses its crest.
 */
const CREST_MASK_SRC = "/crest-mask.webp";

// The crest is drawn as a mask filled with --crest-ink (burgundy-black by
// day, ivory by night), so it takes the palette's own ink in both themes,
// high contrast and forced colours, from one image and with no theme flash.
export const Logo = ({ className }: Props) => (
  <span
    aria-label="Lyóvson.com crest"
    className={cn("crest-mark relative block h-[150px] w-[150px]", className)}
    role="img"
    style={{ "--crest-mask": `url("${CREST_MASK_SRC}")` } as CSSProperties}
  />
);
