import { describe, expect, it } from "vitest";
import { getActivityTypeLabel } from "./activity-type";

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
    ["listen", "Listened to"],
    ["visit", "Visited"],
    ["learn", "Learned"],
  ])("uses past tense (%s -> %s) when finishedAt is set", (type, expected) => {
    expect(
      getActivityTypeLabel(type, { finishedAt: "2026-11-30T00:00:00.000Z" })
    ).toBe(expected);
  });

  it("defaults to past tense when options are omitted", () => {
    expect(getActivityTypeLabel("play")).toBe("Played");
    expect(getActivityTypeLabel("listen")).toBe("Listened to");
  });

  it("falls back to the raw type for unknown values", () => {
    expect(getActivityTypeLabel("custom", { finishedAt: null })).toBe("custom");
  });
});
