import { describe, expect, it } from "vitest";
import {
  chooseFit,
  cropFraction,
  FILL_CROP_LIMITS,
  MEDIA_FRAMES,
  resolveMediaFit,
} from "./fit";

describe("the fit rule", () => {
  it("measures the share a cover crop loses", () => {
    expect(cropFraction(1, 1)).toBe(0);
    expect(cropFraction(2 / 3, 1)).toBeCloseTo(1 / 3);
    expect(cropFraction(3 / 2, 1)).toBeCloseTo(1 / 3);
  });

  it("fills a frame for pictures up to the editorial limit, and mats wide banners", () => {
    // A 1:1 photograph in a captioned card's 1.54 frame loses 35%: it fills.
    expect(chooseFit(1, MEDIA_FRAMES.caption)).toBe("fill");
    expect(chooseFit(1, MEDIA_FRAMES.caption, "picture")).toBe("fill");
    // A 16:9 photograph in a square frame loses 44%: it fills.
    expect(chooseFit(16 / 9, 1)).toBe("fill");
    // A 3:2 photograph in a captioned card's 1.54 frame loses 3%.
    expect(chooseFit(1.5, MEDIA_FRAMES.caption)).toBe("fill");
    // A 2.5:1 wide banner in a square frame loses 60%: it sits whole on its mat.
    expect(chooseFit(2.5, 1)).toBe("mat");
    // The same 2.5:1 banner in a 1.54 card loses 38%: it fills.
    expect(chooseFit(2.5, MEDIA_FRAMES.caption)).toBe("fill");
    expect(FILL_CROP_LIMITS.picture).toBe(0.45);
  });

  it("keeps objects whole past the title-safe limit", () => {
    // A 1.12 album cover in a square loses 11%: it fills.
    expect(chooseFit(1.12, 1, "object")).toBe("fill");
    // A 1:1 cover or artwork in a captioned card's 1.54 frame loses 35%: it mats.
    expect(chooseFit(1, MEDIA_FRAMES.caption, "object")).toBe("mat");
    // A 0.67 book cover in a square thumbnail, or in a captioned card's frame.
    expect(chooseFit(2 / 3, MEDIA_FRAMES.thumbnail, "object")).toBe("mat");
    expect(chooseFit(2 / 3, MEDIA_FRAMES.caption, "object")).toBe("mat");
    // A 0.81 cover loses 19% of a square: it mats.
    expect(chooseFit(0.81, 1, "object")).toBe("mat");
    // A 16:10 (2880×1800) project screenshot in a square hero loses 37.5%: it mats.
    expect(chooseFit(2880 / 1800, 1, "object")).toBe("mat");
    expect(FILL_CROP_LIMITS.object).toBe(0.12);
  });

  it("shows a picture without dimensions whole", () => {
    expect(chooseFit(null, 1)).toBe("mat");
    expect(chooseFit(null, 1, "object")).toBe("mat");
    expect(resolveMediaFit({ url: "x" } as never, 1).base.fit).toBe("mat");
  });

  it("gives a flexing frame the picture's own shape within its range", () => {
    const cover = resolveMediaFit(
      { height: 750, width: 500 },
      MEDIA_FRAMES.hero,
      "object"
    );
    // On a phone the hero's panel takes the cover's shape and fills.
    expect(cover.base).toEqual({ fit: "fill", shapedRatio: 2 / 3 });
    // From g2 the panel is square, and the cover sits whole on its mat.
    expect(cover.g2).toEqual({ fit: "mat", shapedRatio: null });
    // A phone screenshot is taller than the range allows: matted.
    const phone = resolveMediaFit(
      { height: 2532, width: 1170 },
      MEDIA_FRAMES.hero,
      "object"
    );
    expect(phone.base).toEqual({ fit: "mat", shapedRatio: 0.6 });
  });

  it("decides per breakpoint where the frame changes shape", () => {
    // A 1.6 screenshot fits the phone lead's 16:9 (10% crop) but not the g2 half (31% crop).
    const shot = resolveMediaFit(
      { height: 1000, width: 1600 },
      MEDIA_FRAMES.lead,
      "object"
    );
    expect(shot.base.fit).toBe("fill");
    expect(shot.g2?.fit).toBe("mat");
    // A 2.5:1 banner photo fills the phone hero (20% crop) and mats in the square g2 hero (60%).
    const banner = resolveMediaFit(
      { height: 800, width: 2000 },
      MEDIA_FRAMES.hero,
      "picture"
    );
    expect(banner.base).toEqual({ fit: "fill", shapedRatio: 2 });
    expect(banner.g2).toEqual({ fit: "mat", shapedRatio: null });
  });

  it("places a filled picture at its focal point", () => {
    expect(
      resolveMediaFit({ focalX: 30, focalY: 80, height: 1, width: 1 }, 1).focus
    ).toBe("30% 80%");
    expect(resolveMediaFit({ height: 1, width: 1 }, 1).focus).toBe("50% 50%");
  });

  it("keeps an essay picture's own shape: no crop, no mat", () => {
    const essay = resolveMediaFit({ height: 943, width: 728 }, "image");
    expect(essay.base.fit).toBe("fill");
    expect(essay.base.shapedRatio).toBeCloseTo(728 / 943);
  });

  it("keeps sub-360px catalog covers matted on phone heroes instead of stretching them", () => {
    const bookCover = resolveMediaFit(
      { height: 400, width: 261 },
      MEDIA_FRAMES.hero,
      "object"
    );
    expect(bookCover.base).toEqual({ fit: "mat", shapedRatio: null });
    expect(bookCover.g2).toEqual({ fit: "mat", shapedRatio: null });
  });
});
