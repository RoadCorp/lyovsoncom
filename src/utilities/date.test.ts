import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { formatMonthYear, formatShortDate, formatShortDateParts } from "./date";

// Run as a server east of UTC would, where local midnight comes before UTC's.
const originalTimeZone = process.env.TZ;
beforeAll(() => {
  process.env.TZ = "Asia/Yerevan";
});
afterAll(() => {
  process.env.TZ = originalTimeZone;
});

describe("formatShortDate", () => {
  it("shows a four-digit year so the day can't be read as the year", () => {
    expect(formatShortDate("2026-12-01T12:00:00.000Z")).toBe("01 Dec 2026");
  });

  it("shows the UTC day whatever the server's time zone", () => {
    // 23:30 UTC on 31 Dec is already 1 Jan in Yerevan and still 31 Dec in
    // Los Angeles; the stored day is the UTC one.
    expect(formatShortDate("2026-12-31T23:30:00.000Z")).toBe("31 Dec 2026");
    expect(formatShortDate("2026-01-01T00:30:00.000Z")).toBe("01 Jan 2026");
  });

  it("returns null for missing or invalid input", () => {
    expect(formatShortDate(null)).toBeNull();
    expect(formatShortDate("not a date")).toBeNull();
  });
});

describe("formatMonthYear", () => {
  it("uses the UTC month at a month boundary", () => {
    expect(formatMonthYear("2026-11-30T23:30:00.000Z")).toBe("Nov 2026");
  });
});

describe("formatShortDateParts", () => {
  it("splits the UTC day for stacked card labels", () => {
    expect(formatShortDateParts("2026-12-31T23:30:00.000Z")).toEqual({
      dayMonth: "31 Dec",
      year: "2026",
    });
    expect(formatShortDateParts(null)).toBeNull();
  });
});
