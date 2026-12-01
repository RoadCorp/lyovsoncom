import { describe, expect, it } from "vitest";
import { getLyovsonFirstName } from "./lyovson-person";

describe("getLyovsonFirstName", () => {
  it("drops the family name in either spelling", () => {
    expect(getLyovsonFirstName("Rafa Lyóvson")).toBe("Rafa");
    expect(getLyovsonFirstName("Jess Lyovson")).toBe("Jess");
    // Decomposed accent, as some keyboards and pastes produce it.
    expect(getLyovsonFirstName("Rafa Lyóvson")).toBe("Rafa");
  });

  it("keeps a single name and ignores stray spaces", () => {
    expect(getLyovsonFirstName("  Jess ")).toBe("Jess");
    expect(getLyovsonFirstName(null)).toBe("");
  });
});
