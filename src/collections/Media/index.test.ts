import { describe, expect, it } from "vitest";
import { Media } from "@/collections/Media";

describe("the media library's thumbnails", () => {
  const upload = typeof Media.upload === "object" ? Media.upload : {};

  it("reads the stored URL, which keeps the file's own Blob folder", () => {
    // Payload's lists select every upload field only for a function.
    expect(typeof upload.adminThumbnail).toBe("function");
    const url = "https://blob.test/folder-id/cover-300x375.jpg";
    const thumbnailOf = upload.adminThumbnail as (args: {
      doc: Record<string, unknown>;
    }) => unknown;
    expect(thumbnailOf({ doc: { variants: { thumbnail: { url } } } })).toBe(
      url
    );
    expect(thumbnailOf({ doc: { mimeType: "video/mp4" } })).toBeNull();
  });
});
