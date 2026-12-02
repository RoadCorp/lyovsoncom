import { describe, expect, it } from "vitest";
import { getActivityTypeLabel } from "./activity-type";

const WHITESPACE = /\s/u;

describe("getActivityTypeLabel", () => {
  it.each([
    ["play", "Playing"],
    ["read", "Reading"],
    ["watch", "Watching"],
    ["listen", "Listening"],
    ["visit", "Visiting"],
    ["learn", "Learning"],
  ])(
    "uses present tense (%s -> %s) when finishedAt is empty",
    (type, expected) => {
      expect(getActivityTypeLabel(type, { finishedAt: null })).toBe(expected);
      expect(getActivityTypeLabel(type, { finishedAt: undefined })).toBe(
        expected
      );
      expect(getActivityTypeLabel(type, { finishedAt: "" })).toBe(expected);
    }
  );

  it.each([
    ["play", "Played"],
    ["read", "Read"],
    ["watch", "Watched"],
    ["listen", "Heard"],
    ["visit", "Visited"],
    ["learn", "Learned"],
  ])(
    "uses one-word past tense (%s -> %s) when finishedAt is set",
    (type, expected) => {
      const label = getActivityTypeLabel(type, {
        finishedAt: "2026-11-30T00:00:00.000Z",
      });
      expect(label).toBe(expected);
      expect(label).not.toMatch(WHITESPACE);
    }
  );

  it("defaults to past tense when options are omitted", () => {
    expect(getActivityTypeLabel("play")).toBe("Played");
    expect(getActivityTypeLabel("listen")).toBe("Heard");
  });

  it("falls back to the raw type for unknown values", () => {
    expect(getActivityTypeLabel("custom", { finishedAt: null })).toBe("custom");
  });
});
