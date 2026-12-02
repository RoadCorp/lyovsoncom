import type { Field } from "payload";

const options = [
  { label: "Book", value: "book" },
  { label: "Movie", value: "movie" },
  { label: "TV Show", value: "tvShow" },
  { label: "Video Game", value: "videoGame" },
  { label: "Music", value: "music" },
  { label: "Podcast", value: "podcast" },
  { label: "Series", value: "series" },
  { label: "Person", value: "person" },
  { label: "Organization", value: "organization" },
  { label: "Course", value: "course" },
  { label: "Software", value: "software" },
  { label: "Match", value: "match" },
  { label: "Place", value: "place" },
  { label: "Event", value: "event" },
  { label: "Article", value: "article" },
  { label: "Video", value: "video" },
  { label: "Other", value: "other" },
] as const;

export const REFERENCE_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  options.map(({ label, value }) => [value, label])
);

/** Companies and software carry logos meant for a light ground, which must not
 * be cropped and sit on the neutral logo mat. Match graphics sit on the
 * ambient blurred object mat like covers and posters. */
export const showsLogo = (type: string) =>
  type === "organization" || type === "software";

/** People, places and events carry photographs (pictures); every other
 * reference carries a cover, poster, artwork or logo (an object, shown whole
 * past 12% crop). */
export const referenceMediaSubject = (type?: string): "picture" | "object" =>
  type === "person" || type === "place" || type === "event"
    ? "picture"
    : "object";

/** The type picks the catalog the reference is searched in. */
export const referenceTypeField: Field = {
  name: "type",
  type: "select",
  required: true,
  options: [...options],
  admin: {
    description:
      "Books search Open Library, films and shows TMDB, games IGDB, music MusicBrainz, podcasts Apple Podcasts; the rest Wikidata",
  },
};
