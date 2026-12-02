import { describe, expect, it } from "vitest";
import { buildSeoMetadata, getSocialImage } from "./seo-metadata";

const OPTIMIZED_BLOB_URL =
  /\/_next\/image\?url=https%3A%2F%2Fabc123\.public\.blob\.vercel-storage\.com%2FFinding%2520the%2520Truth%2520wide\.png&w=1200&q=75$/u;

describe("social preview images", () => {
  it("serves Blob uploads through the optimizer at the Open Graph width", () => {
    const image = getSocialImage({
      url: "https://abc123.public.blob.vercel-storage.com/Finding%20the%20Truth%20wide.png",
      width: 2400,
      height: 1260,
      alt: "Cover",
    });
    expect(image.url).toMatch(OPTIMIZED_BLOB_URL);
    expect(image).toMatchObject({ width: 1200, height: 630, alt: "Cover" });
  });

  it("leaves other images unchanged", () => {
    expect(
      getSocialImage({ url: "https://www.lyovson.com/og-default.png" })
    ).toMatchObject({ url: "https://www.lyovson.com/og-default.png" });
  });
});

describe("buildSeoMetadata", () => {
  it("uses an absolute title when the page title equals the site name", () => {
    const meta = buildSeoMetadata({
      title: "Lyóvson.com",
      description: "Case study",
    });
    expect(meta.title).toEqual({ absolute: "Lyóvson.com" });
  });

  it("collapses raw line breaks and extra spaces in meta descriptions", () => {
    const meta = buildSeoMetadata({
      title: "Essay",
      description: "Line one.\n“Line two.”\n\n  Line three.",
    });
    expect(meta.description).toBe("Line one. “Line two.” Line three.");
    expect(meta.openGraph?.description).toBe(
      "Line one. “Line two.” Line three."
    );
  });
});
