import { describe, expect, it } from "vitest";
import { getPostLabel } from "./post-label";

const topics = [
  { id: 1, name: "Programming", slug: "programming" },
  { id: 2, name: "Tech", slug: "tech" },
] as never;

describe("getPostLabel", () => {
  it("calls an article by its first topic and any other post by its type", () => {
    expect(getPostLabel({ topics, type: "article" })).toBe("Programming");
    expect(getPostLabel({ topics, type: undefined })).toBe("Programming");
    expect(getPostLabel({ topics: [], type: "article" })).toBe("article");
    expect(getPostLabel({ topics, type: "review" })).toBe("review");
  });
});
