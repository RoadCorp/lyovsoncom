import { describe, expect, it } from "vitest";
import type { Reference } from "@/payload-types";
import {
  formatMatchCaption,
  formatMatchMeta,
  formatMatchScore,
  formatMatchSummary,
  formatPlaceOrEventMeta,
  getMatchCrests,
  getMatchParties,
} from "./match";

const premierLeague = {
  id: 100,
  slug: "premier-league",
  title: "Premier League",
  type: "organization",
} as unknown as Reference;

const newcastle = {
  id: 101,
  slug: "newcastle-united",
  title: "Newcastle United",
  type: "organization",
} as unknown as Reference;

const manUnited = {
  id: 102,
  slug: "manchester-united",
  title: "Manchester United",
  type: "organization",
} as unknown as Reference;

const baseMatch = {
  id: 138,
  slug: "newcastle-united-vs-manchester-united-2026-12-02",
  title: "Newcastle United vs Manchester United",
  type: "match",
  competition: premierLeague,
  home: newcastle,
  away: manUnited,
  round: "Matchday 13",
  venue: "St. James' Park",
  kickoff: "2026-12-02T20:15:00.000Z",
} as unknown as Reference;

describe("match utilities", () => {
  it("formats score only when status is final and both scores are numbers", () => {
    expect(
      formatMatchScore({
        ...baseMatch,
        scoreAway: 1,
        scoreHome: 2,
        status: "final",
      })
    ).toBe("2–1");

    expect(
      formatMatchScore({
        ...baseMatch,
        scoreAway: 1,
        scoreHome: 1,
        scoreNote: "4–3 pens",
        status: "final",
      })
    ).toBe("1–1 (4–3 pens)");

    expect(
      formatMatchScore({
        ...baseMatch,
        scoreAway: 0,
        scoreHome: 0,
        status: "final",
      })
    ).toBe("0–0");

    expect(
      formatMatchScore({
        ...baseMatch,
        scoreAway: 1,
        scoreHome: 2,
        status: "live",
      })
    ).toBeNull();

    expect(
      formatMatchScore({
        ...baseMatch,
        scoreAway: 1,
        scoreHome: 2,
        status: "scheduled",
      })
    ).toBeNull();

    expect(
      formatMatchScore({
        ...baseMatch,
        scoreAway: 1,
        scoreHome: 2,
        status: null,
      })
    ).toBeNull();

    expect(
      formatMatchScore({
        ...baseMatch,
        scoreAway: null,
        scoreHome: 2,
        status: "final",
      })
    ).toBeNull();

    expect(
      formatMatchScore({
        ...baseMatch,
        scoreAway: 1,
        scoreHome: 2,
        status: "final",
        type: "other",
      })
    ).toBeNull();
  });

  it("formats competition, round, and venue cleanly", () => {
    expect(formatMatchMeta(baseMatch)).toBe(
      "Premier League · Matchday 13 · St. James' Park"
    );

    expect(
      formatMatchMeta({
        ...baseMatch,
        competition: 100,
        round: null,
      })
    ).toBe("St. James' Park");

    expect(formatMatchMeta({ ...baseMatch, type: "movie" })).toBeNull();
  });

  it("combines final score and metadata into a summary", () => {
    expect(
      formatMatchSummary({
        ...baseMatch,
        scoreAway: 1,
        scoreHome: 2,
        status: "final",
      })
    ).toBe("2–1 · Premier League · Matchday 13 · St. James' Park");

    expect(
      formatMatchSummary({
        ...baseMatch,
        scoreAway: 1,
        scoreHome: 2,
        status: "live",
      })
    ).toBe("Premier League · Matchday 13 · St. James' Park");
  });

  it("extracts populated match parties only for match references", () => {
    expect(getMatchParties(baseMatch)).toEqual({
      away: manUnited,
      competition: premierLeague,
      home: newcastle,
    });

    expect(getMatchParties({ ...baseMatch, type: "other" })).toEqual({
      away: null,
      competition: null,
      home: null,
    });
  });

  it("draws a match by its crests only when it has the pair, and then leaves the score to them", () => {
    const final = {
      ...baseMatch,
      scoreAway: 1,
      scoreHome: 2,
      status: "final",
    } as Reference;
    expect(getMatchCrests(final)).toBeNull();
    expect(formatMatchCaption(final)).toBe(
      "2–1 · Premier League · Matchday 13 · St. James' Park"
    );

    const crested = {
      ...final,
      away: { ...manUnited, image: { id: 2 } },
      home: { ...newcastle, image: { id: 1 } },
    } as unknown as Reference;
    expect(getMatchCrests(crested)).toMatchObject({
      away: { title: "Manchester United" },
      home: { title: "Newcastle United" },
    });
    expect(formatMatchCaption(crested)).toBe(
      "Premier League · Matchday 13 · St. James' Park"
    );
    expect(getMatchCrests({ ...crested, home: 101 })).toBeNull();
  });

  it("formats location and venue metadata for place and event references", () => {
    expect(
      formatPlaceOrEventMeta({
        location: "Yerevan, Armenia",
        type: "place",
      })
    ).toBe("Yerevan, Armenia");

    expect(
      formatPlaceOrEventMeta({
        location: "London, UK",
        type: "event",
        venue: "Royal Albert Hall",
      })
    ).toBe("Royal Albert Hall · London, UK");

    expect(
      formatPlaceOrEventMeta({
        location: "Yerevan, Armenia",
        type: "event",
      })
    ).toBe("Yerevan, Armenia");

    expect(
      formatPlaceOrEventMeta({
        location: "Yerevan, Armenia",
        type: "book",
      })
    ).toBeNull();
  });
});
