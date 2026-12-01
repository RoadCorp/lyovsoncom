import { describe, expect, it } from "vitest";
import {
  chooseFit,
  cropFraction,
  FILL_CROP_LIMIT,
  MEDIA_FRAMES,
  resolveMediaFit,
} from "./fit";

describe("the fit rule", () => {
  it("measures the share a cover crop loses", () => {
    expect(cropFraction(1, 1)).toBe(0);
    expect(cropFraction(2 / 3, 1)).toBeCloseTo(1 / 3);
    expect(cropFraction(3 / 2, 1)).toBeCloseTo(1 / 3);
  });

  it("fills a frame when the crop stays under the limit", () => {
    expect(FILL_CROP_LIMIT).toBe(0.12);
    // A 1.12 album cover in a square loses 11%: it fills.
    expect(chooseFit(1.12, 1)).toBe("fill");
    // A 3:2 photograph in a captioned card's 1.54 frame loses 3%.
    expect(chooseFit(1.5, MEDIA_FRAMES.caption)).toBe("fill");
  });

  it("shows the whole picture on its mat past the limit", () => {
    // A 2:3 book cover in a square, or in a captioned card's frame.
    expect(chooseFit(2 / 3, 1)).toBe("mat");
    expect(chooseFit(2 / 3, MEDIA_FRAMES.caption)).toBe("mat");
    // A 0.81 portrait loses 19% of a square.
    expect(chooseFit(0.81, 1)).toBe("mat");
    // A wide banner in a square.
    expect(chooseFit(2.5, 1)).toBe("mat");
  });

  it("shows a picture without dimensions whole", () => {
    expect(chooseFit(null, 1)).toBe("mat");
    expect(resolveMediaFit({ url: "x" } as never, 1).base.fit).toBe("mat");
  });

  it("gives a flexing frame the picture's own shape within its range", () => {
    const cover = resolveMediaFit(
      { height: 750, width: 500 },
      MEDIA_FRAMES.hero
    );
    // On a phone the hero's panel takes the cover's shape and fills.
    expect(cover.base).toEqual({ fit: "fill", shapedRatio: 2 / 3 });
    // From g2 the panel is square, and the cover sits whole on its mat.
    expect(cover.g2).toEqual({ fit: "mat", shapedRatio: null });
    // A phone screenshot is taller than the range allows: matted.
    const phone = resolveMediaFit(
      { height: 2532, width: 1170 },
      MEDIA_FRAMES.hero
    );
    expect(phone.base).toEqual({ fit: "mat", shapedRatio: 0.6 });
  });

  it("decides per breakpoint where the frame changes shape", () => {
    // A 1.6 screenshot fits the phone lead's 16:9 but not the g2 half.
    const shot = resolveMediaFit(
      { height: 1000, width: 1600 },
      MEDIA_FRAMES.lead
    );
    expect(shot.base.fit).toBe("fill");
    expect(shot.g2?.fit).toBe("mat");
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
});
