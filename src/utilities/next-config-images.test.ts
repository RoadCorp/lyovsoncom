import { describe, expect, it } from "vitest";
import {
  CARD_FULL_IMAGE_SIZE,
  CARD_THUMBNAIL_IMAGE_SIZE,
  CARD_WIDE_IMAGE_SIZE,
} from "@/components/Media/image-sizes";
import nextConfig from "../../next.config";
import { DEFAULT_OPEN_GRAPH_IMAGE_WIDTH } from "./seo-metadata";

const widths = [
  ...(nextConfig.images?.imageSizes ?? []),
  ...(nextConfig.images?.deviceSizes ?? []),
];

/** The file a browser picks for a slot at a pixel density. */
const pick = (size: string, density: number) =>
  widths.find((width) => width >= Number.parseInt(size, 10) * density);

describe("image widths", () => {
  it("fit the card slots without padding every srcset", () => {
    expect([1, 2, 3].map((x) => pick(CARD_THUMBNAIL_IMAGE_SIZE, x))).toEqual([
      128, 256, 400,
    ]);
    expect([1, 2, 3].map((x) => pick(CARD_FULL_IMAGE_SIZE, x))).toEqual([
      400, 828, 1200,
    ]);
    expect([1, 2].map((x) => pick(CARD_WIDE_IMAGE_SIZE, x))).toEqual([
      828, 1920,
    ]);
    expect(widths).toHaveLength(6);
  });

  it("include the width share images ask for, which Next refuses otherwise", () => {
    expect(widths).toContain(DEFAULT_OPEN_GRAPH_IMAGE_WIDTH);
  });
});
