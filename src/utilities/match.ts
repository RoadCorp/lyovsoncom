import type { Media, Reference } from "@/payload-types";

type MatchReferenceLike = Partial<
  Pick<
    Reference,
    | "away"
    | "competition"
    | "home"
    | "kickoff"
    | "location"
    | "round"
    | "scoreAway"
    | "scoreHome"
    | "scoreNote"
    | "status"
    | "type"
    | "venue"
  >
> | null;

function populatedReference(
  value: number | Reference | null | undefined
): Reference | null {
  return typeof value === "object" && value !== null && value.title
    ? value
    : null;
}

/**
 * Formats a final match score ("2–1") only when the match is explicitly marked
 * final and both scores are present. Never displays a score for scheduled,
 * live, or incomplete records.
 */
export function formatMatchScore(
  reference: MatchReferenceLike | undefined
): string | null {
  if (
    reference?.type !== "match" ||
    reference.status !== "final" ||
    typeof reference.scoreHome !== "number" ||
    typeof reference.scoreAway !== "number" ||
    !Number.isFinite(reference.scoreHome) ||
    !Number.isFinite(reference.scoreAway)
  ) {
    return null;
  }

  const baseScore = `${reference.scoreHome}–${reference.scoreAway}`;
  const note = reference.scoreNote?.trim();
  return note ? `${baseScore} (${note})` : baseScore;
}

/**
 * Competition, round and venue as a single metadata line:
 * "Premier League · Matchday 13 · St. James' Park".
 */
export function formatMatchMeta(
  reference: MatchReferenceLike | undefined
): string | null {
  if (reference?.type !== "match") {
    return null;
  }

  const competition = populatedReference(reference.competition);
  const parts = [
    competition?.title?.trim(),
    reference.round?.trim(),
    reference.venue?.trim(),
  ].filter((part): part is string => Boolean(part));

  return parts.length > 0 ? parts.join(" · ") : null;
}

/**
 * Final score (when final) followed by competition, round and venue.
 */
export function formatMatchSummary(
  reference: MatchReferenceLike | undefined
): string | null {
  const parts = [
    formatMatchScore(reference),
    formatMatchMeta(reference),
  ].filter((part): part is string => Boolean(part));

  return parts.length > 0 ? parts.join(" · ") : null;
}

/**
 * Populated competition and club references for a match.
 */
export function getMatchParties(reference: MatchReferenceLike | undefined): {
  away: Reference | null;
  competition: Reference | null;
  home: Reference | null;
} {
  if (reference?.type !== "match") {
    return { away: null, competition: null, home: null };
  }

  return {
    away: populatedReference(reference.away),
    competition: populatedReference(reference.competition),
    home: populatedReference(reference.home),
  };
}

interface MatchSide {
  crest: Media;
  title: string;
}

function matchSide(team: Reference | null): MatchSide | null {
  return team?.image && typeof team.image === "object"
    ? { crest: team.image, title: team.title }
    : null;
}

/** Both teams' crests, or null unless the match has the pair. */
export function getMatchCrests(
  reference: MatchReferenceLike | undefined
): { away: MatchSide; home: MatchSide } | null {
  const parties = getMatchParties(reference);
  const away = matchSide(parties.away);
  const home = matchSide(parties.home);
  return away && home ? { away, home } : null;
}

/**
 * The line beside a match's picture: the crests' plate shows the score, so
 * it is left out there.
 */
export function formatMatchCaption(
  reference: MatchReferenceLike | undefined
): string | null {
  return getMatchCrests(reference)
    ? formatMatchMeta(reference)
    : formatMatchSummary(reference);
}

/**
 * Location/venue line for `place` ("Yerevan, Armenia") and `event`
 * ("Royal Albert Hall · London, UK") references.
 */
export function formatPlaceOrEventMeta(
  reference: MatchReferenceLike | undefined
): string | null {
  if (reference?.type === "place") {
    return reference.location?.trim() || null;
  }
  if (reference?.type === "event") {
    const parts = [reference.venue?.trim(), reference.location?.trim()].filter(
      (part): part is string => Boolean(part)
    );
    return parts.length > 0 ? parts.join(" · ") : null;
  }
  return null;
}
