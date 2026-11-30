import { describe, expect, it } from "vitest";
import { buildGrokipediaUrl, validateGrokipediaUrl } from "./grokipedia";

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

  it("rejects non-Grokipedia or non-HTTPS URLs", () => {
    expect(validateGrokipediaUrl("http://grokipedia.com/page/Dune")).toEqual(
      expect.any(String)
    );
    expect(validateGrokipediaUrl("https://en.wikipedia.org/wiki/Dune")).toEqual(
      expect.any(String)
    );
    expect(validateGrokipediaUrl("not a url")).toEqual(expect.any(String));
  });
});
