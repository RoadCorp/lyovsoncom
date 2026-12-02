import { describe, expect, it } from "vitest";
import { cleanReferenceDescription } from "./reference-description";

describe("cleanReferenceDescription", () => {
  it("trims redundant author and year from Wikidata stubs and capitalizes the genre", () => {
    expect(
      cleanReferenceDescription("science fiction novel by James S. A. Corey", {
        creator: "James S. A. Corey",
        year: 2014,
      })
    ).toBe("Science fiction novel");

    expect(
      cleanReferenceDescription("2003 novel by Jim Butcher", {
        creator: "Jim Butcher",
        year: 2003,
      })
    ).toBe("Novel");
  });

  it("preserves full prose descriptions untouched", () => {
    const prose =
      "A sprawling tale of humanity expanding across the solar system. Written by James S. A. Corey.";
    expect(
      cleanReferenceDescription(prose, {
        creator: "James S. A. Corey",
        year: 2014,
      })
    ).toBe(prose);
  });

  it("returns null for empty inputs", () => {
    expect(cleanReferenceDescription(null, { creator: "A", year: 2020 })).toBe(
      null
    );
    expect(cleanReferenceDescription("   ", { creator: "A", year: 2020 })).toBe(
      null
    );
  });
});
