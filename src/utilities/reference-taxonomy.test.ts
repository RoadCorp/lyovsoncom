import { describe, expect, it } from "vitest";
import type { Activity } from "@/payload-types";
import {
  ACTIVITY_KIND_TYPES,
  ACTIVITY_TYPE_BY_REFERENCE_TYPE,
  formatActivityRating,
  getReferenceKindSlug,
  getReferenceMeta,
  getReferenceTone,
  getRevisitActivityIds,
  REFERENCE_TYPES,
  referenceTypeFromSlug,
} from "./reference-taxonomy";

describe("reference taxonomy", () => {
  it("maps every reference type cleanly to unique slugs and tones", () => {
    const slugs = REFERENCE_TYPES.map((type) => getReferenceKindSlug(type));
    expect(new Set(slugs).size).toBe(REFERENCE_TYPES.length);
    for (const type of REFERENCE_TYPES) {
      expect(referenceTypeFromSlug(getReferenceKindSlug(type))).toBe(type);
    }
    expect(getReferenceMeta("match").pluralLabel).toBe("Matches");
    expect(getReferenceTone("match")).toBe("match");
    expect(getReferenceTone("tvShow")).toBe("tv");
    expect(getReferenceTone("book")).toBe("book");
    expect(ACTIVITY_TYPE_BY_REFERENCE_TYPE.book).toBe("listen");
    expect(ACTIVITY_TYPE_BY_REFERENCE_TYPE.match).toBe("watch");
    expect(ACTIVITY_TYPE_BY_REFERENCE_TYPE.place).toBe("visit");
    expect(ACTIVITY_KIND_TYPES).toContain("match");
    expect(ACTIVITY_KIND_TYPES).not.toContain("person");
    expect(ACTIVITY_KIND_TYPES).not.toContain("organization");
  });

  it("formats single and multi-participant ratings cleanly", () => {
    expect(formatActivityRating({ reviews: [] })).toBeNull();
    expect(
      formatActivityRating({
        reviews: [{ lyovson: 1, note: "Great", rating: 9 }],
      })
    ).toBe("9/10");
    expect(
      formatActivityRating({
        reviews: [
          { lyovson: 1, rating: 9 },
          { lyovson: 3, rating: 8 },
        ],
      })
    ).toBe("9 · 8");
  });

  it("auto-detects repeat logs per participant chronologically", () => {
    const first = {
      id: 1,
      participants: [1],
      finishedAt: "2025-05-01T00:00:00.000Z",
    } as unknown as Activity;
    const secondDifferentPerson = {
      id: 2,
      participants: [3],
      finishedAt: "2025-06-01T00:00:00.000Z",
    } as unknown as Activity;
    const thirdRewatch = {
      id: 3,
      participants: [1, 3],
      finishedAt: "2026-01-10T00:00:00.000Z",
    } as unknown as Activity;

    const revisits = getRevisitActivityIds([
      thirdRewatch,
      first,
      secondDifferentPerson,
    ]);
    expect(revisits.has(1)).toBe(false);
    expect(revisits.has(2)).toBe(false);
    expect(revisits.has(3)).toBe(true);
  });
});
