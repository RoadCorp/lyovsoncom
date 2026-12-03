import type { Activity, Reference } from "@/payload-types";

export type ReferenceType = Reference["type"];

export type ReferenceTone =
  | "book"
  | "movie"
  | "tv"
  | "match"
  | "audio"
  | "game"
  | "place"
  | "learn"
  | "entity";

type ReferenceMediaPresentation = "picture" | "logo" | "object";
type ReferenceRole = "experience" | "entity";

export interface ReferenceTaxonomyEntry {
  defaultActivity?: Activity["activityType"];
  label: string;
  mediaPresentation: ReferenceMediaPresentation;
  pluralLabel: string;
  role: ReferenceRole;
  slug: string;
  tone: ReferenceTone;
}

/**
 * Single source of truth for every reference type's labels, URL slug, role
 * (logged experience vs linked entity hub), media framing, default admin
 * activity verb, and archival pigment family.
 */
export const REFERENCE_TAXONOMY: Record<ReferenceType, ReferenceTaxonomyEntry> =
  {
    book: {
      // Every book logged so far has been an audiobook, so default admin to listen.
      defaultActivity: "listen",
      label: "Book",
      mediaPresentation: "object",
      pluralLabel: "Books",
      role: "experience",
      slug: "books",
      tone: "book",
    },
    movie: {
      defaultActivity: "watch",
      label: "Movie",
      mediaPresentation: "object",
      pluralLabel: "Movies",
      role: "experience",
      slug: "movies",
      tone: "movie",
    },
    tvShow: {
      defaultActivity: "watch",
      label: "TV Show",
      mediaPresentation: "object",
      pluralLabel: "TV Shows",
      role: "experience",
      slug: "tv-shows",
      tone: "tv",
    },
    videoGame: {
      defaultActivity: "play",
      label: "Video Game",
      mediaPresentation: "object",
      pluralLabel: "Games",
      role: "experience",
      slug: "games",
      tone: "game",
    },
    music: {
      defaultActivity: "listen",
      label: "Music",
      mediaPresentation: "object",
      pluralLabel: "Music",
      role: "experience",
      slug: "music",
      tone: "audio",
    },
    podcast: {
      defaultActivity: "listen",
      label: "Podcast",
      mediaPresentation: "object",
      pluralLabel: "Podcasts",
      role: "experience",
      slug: "podcasts",
      tone: "audio",
    },
    series: {
      label: "Series",
      mediaPresentation: "object",
      pluralLabel: "Series",
      role: "entity",
      slug: "series",
      tone: "entity",
    },
    person: {
      label: "Person",
      mediaPresentation: "picture",
      pluralLabel: "People",
      role: "entity",
      slug: "people",
      tone: "entity",
    },
    organization: {
      label: "Organization",
      mediaPresentation: "logo",
      pluralLabel: "Organizations",
      role: "entity",
      slug: "organizations",
      tone: "entity",
    },
    course: {
      defaultActivity: "learn",
      label: "Course",
      mediaPresentation: "object",
      pluralLabel: "Courses",
      role: "experience",
      slug: "courses",
      tone: "learn",
    },
    software: {
      label: "Software",
      mediaPresentation: "logo",
      pluralLabel: "Software",
      role: "entity",
      slug: "software",
      tone: "entity",
    },
    match: {
      defaultActivity: "watch",
      label: "Match",
      mediaPresentation: "object",
      pluralLabel: "Matches",
      role: "experience",
      slug: "matches",
      tone: "match",
    },
    place: {
      defaultActivity: "visit",
      label: "Place",
      mediaPresentation: "picture",
      pluralLabel: "Places",
      role: "experience",
      slug: "places",
      tone: "place",
    },
    event: {
      defaultActivity: "visit",
      label: "Event",
      mediaPresentation: "picture",
      pluralLabel: "Events",
      role: "experience",
      slug: "events",
      tone: "place",
    },
    article: {
      defaultActivity: "read",
      label: "Article",
      mediaPresentation: "object",
      pluralLabel: "Articles",
      role: "experience",
      slug: "articles",
      tone: "book",
    },
    video: {
      defaultActivity: "watch",
      label: "Video",
      mediaPresentation: "object",
      pluralLabel: "Videos",
      role: "experience",
      slug: "videos",
      tone: "tv",
    },
    other: {
      label: "Other",
      mediaPresentation: "object",
      pluralLabel: "Other",
      role: "experience",
      slug: "other",
      tone: "entity",
    },
  };

export const REFERENCE_TYPES = Object.keys(
  REFERENCE_TAXONOMY
) as ReferenceType[];

export const ACTIVITY_KIND_TYPES = REFERENCE_TYPES.filter(
  (type) => REFERENCE_TAXONOMY[type].role === "experience"
);

export const ACTIVITY_TYPE_BY_REFERENCE_TYPE: Partial<
  Record<ReferenceType, Activity["activityType"]>
> = Object.fromEntries(
  REFERENCE_TYPES.flatMap((type) => {
    const defaultActivity = REFERENCE_TAXONOMY[type].defaultActivity;
    return defaultActivity ? [[type, defaultActivity]] : [];
  })
);

const SLUG_TO_REFERENCE_TYPE = new Map<string, ReferenceType>(
  REFERENCE_TYPES.map((type) => [REFERENCE_TAXONOMY[type].slug, type])
);

export function getReferenceMeta(
  type: string | null | undefined
): ReferenceTaxonomyEntry {
  if (type && type in REFERENCE_TAXONOMY) {
    return REFERENCE_TAXONOMY[type as ReferenceType];
  }
  return REFERENCE_TAXONOMY.other;
}

export function getReferenceTone(
  type: string | null | undefined
): ReferenceTone {
  return getReferenceMeta(type).tone;
}

export function getReferenceKindSlug(type: ReferenceType): string {
  return REFERENCE_TAXONOMY[type].slug;
}

export function referenceTypeFromSlug(slug: string): ReferenceType | null {
  return SLUG_TO_REFERENCE_TYPE.get(slug) ?? null;
}

/**
 * Formats review ratings on an activity card: "9/10" for a single rating,
 * or "9 · 8" when multiple participants rated it.
 */
export function formatActivityRating(
  activity: Pick<Activity, "reviews">
): string | null {
  const ratings = (activity.reviews ?? [])
    .map((review) => review.rating)
    .filter(
      (rating): rating is number =>
        typeof rating === "number" && Number.isFinite(rating)
    );
  if (ratings.length === 0) {
    return null;
  }
  if (ratings.length === 1) {
    return `${ratings[0]}/10`;
  }
  return ratings.join(" · ");
}

function activityChronologyMs(activity: Activity): number {
  const raw =
    activity.finishedAt ||
    activity.startedAt ||
    activity.publishedAt ||
    activity.createdAt;
  const parsed = raw ? Date.parse(raw) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Identifies repeat logs (rereads / rewatches) for a single reference hub:
 * any entry where at least one participant already logged an earlier entry
 * for the same reference.
 */
export function getRevisitActivityIds(activities: Activity[]): Set<number> {
  const revisits = new Set<number>();
  if (activities.length < 2) {
    return revisits;
  }

  const chronological = [...activities].sort(
    (a, b) => activityChronologyMs(a) - activityChronologyMs(b) || a.id - b.id
  );
  const seenParticipants = new Set<number>();

  for (const activity of chronological) {
    const participantIds = (activity.participants ?? [])
      .map((participant) =>
        typeof participant === "object" ? participant?.id : participant
      )
      .filter((id): id is number => typeof id === "number");

    if (participantIds.some((id) => seenParticipants.has(id))) {
      revisits.add(activity.id);
    }

    for (const id of participantIds) {
      seenParticipants.add(id);
    }
  }

  return revisits;
}
