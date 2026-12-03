import type { Field } from "payload";
import {
  getReferenceMeta,
  REFERENCE_TAXONOMY,
  REFERENCE_TYPES,
} from "@/utilities/reference-taxonomy";

const options = REFERENCE_TYPES.map((value) => ({
  label: REFERENCE_TAXONOMY[value].label,
  value,
}));

export const REFERENCE_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  options.map(({ label, value }) => [value, label])
);

/** Companies and software carry logos meant for a light ground, which must not
 * be cropped and sit on the neutral logo mat. Match graphics sit on the
 * ambient blurred object mat like covers and posters. */
export const showsLogo = (type: string) =>
  getReferenceMeta(type).mediaPresentation === "logo";

/** People, places and events carry photographs (pictures); every other
 * reference carries a cover, poster, artwork or logo (an object, shown whole
 * past 12% crop). */
export const referenceMediaSubject = (type?: string): "picture" | "object" =>
  getReferenceMeta(type).mediaPresentation === "picture" ? "picture" : "object";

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
