import { describe, expect, it, vi } from "vitest";
import {
  buildGrokipediaUrl,
  resolveVerifiedGrokipediaUrl,
  validateGrokipediaUrl,
  verifyGrokipediaUrl,
} from "./grokipedia";

describe("buildGrokipediaUrl", () => {
  it("builds MediaWiki-style Grokipedia article URLs", () => {
    expect(buildGrokipediaUrl("Grand Theft Auto VI")).toBe(
      "https://grokipedia.com/page/Grand_Theft_Auto_VI"
    );
    expect(buildGrokipediaUrl("Dune (novel)")).toBe(
      "https://grokipedia.com/page/Dune_(novel)"
    );
    expect(buildGrokipediaUrl("The Witcher 3: Wild Hunt")).toBe(
      "https://grokipedia.com/page/The_Witcher_3:_Wild_Hunt"
    );
  });

  it("encodes reserved characters and trims whitespace", () => {
    expect(buildGrokipediaUrl("  What If?  ")).toBe(
      "https://grokipedia.com/page/What_If%3F"
    );
    expect(buildGrokipediaUrl("   ")).toBeNull();
    expect(buildGrokipediaUrl(null)).toBeNull();
  });
});

describe("validateGrokipediaUrl", () => {
  it("allows empty values and valid grokipedia.com HTTPS URLs", () => {
    expect(validateGrokipediaUrl(null)).toBe(true);
    expect(validateGrokipediaUrl("")).toBe(true);
    expect(
      validateGrokipediaUrl("https://grokipedia.com/page/Grand_Theft_Auto_VI")
    ).toBe(true);
    expect(
      validateGrokipediaUrl("https://www.grokipedia.com/page/Dune_(novel)")
    ).toBe(true);
  });

  it("rejects non-Grokipedia, root-only, or non-HTTPS URLs", () => {
    expect(validateGrokipediaUrl("http://grokipedia.com/page/Dune")).toEqual(
      expect.any(String)
    );
    expect(validateGrokipediaUrl("https://grokipedia.com/")).toEqual(
      expect.any(String)
    );
    expect(validateGrokipediaUrl("https://en.wikipedia.org/wiki/Dune")).toEqual(
      expect.any(String)
    );
    expect(validateGrokipediaUrl("not a url")).toEqual(expect.any(String));
  });
});

describe("verifyGrokipediaUrl & resolveVerifiedGrokipediaUrl", () => {
  it("returns the URL on HTTP 200 and null on 404 or network failure", async () => {
    const okFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 200 }));
    await expect(
      resolveVerifiedGrokipediaUrl("Dune (novel)", okFetch)
    ).resolves.toBe("https://grokipedia.com/page/Dune_(novel)");
    expect(okFetch).toHaveBeenCalledWith(
      "https://grokipedia.com/page/Dune_(novel)",
      expect.objectContaining({ method: "HEAD", redirect: "follow" })
    );

    const notFoundFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null, { status: 404 }));
    await expect(
      resolveVerifiedGrokipediaUrl("UEFA Conference League", notFoundFetch)
    ).resolves.toBeNull();

    const failingFetch = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new Error("timeout"));
    await expect(
      verifyGrokipediaUrl("https://grokipedia.com/page/Dune", failingFetch)
    ).resolves.toBeNull();
  });

  it("rejects off-domain redirects even when HTTP 200", async () => {
    const redirected = new Response(null, { status: 200 });
    Object.defineProperty(redirected, "url", {
      value: "https://example.com/phish",
    });
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(redirected);
    await expect(
      verifyGrokipediaUrl("https://grokipedia.com/page/Dune", fetchMock)
    ).resolves.toBeNull();
  });
});
