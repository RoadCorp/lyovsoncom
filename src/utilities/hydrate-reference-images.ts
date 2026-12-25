import type { Payload } from "payload";
import type { Activity, Reference } from "@/payload-types";

const isId = (value: unknown): value is number => typeof value === "number";

const isReference = (value: unknown): value is Reference =>
  typeof value === "object" && value !== null;

/** One read of the documents behind a list of numeric ids, by id. */
async function findByIds<Slug extends "media" | "references">(
  payload: Payload,
  collection: Slug,
  values: unknown[]
) {
  const ids = [...new Set(values.filter(isId))];
  const { docs } =
    ids.length > 0
      ? await payload.find({
          collection,
          depth: 0,
          limit: ids.length,
          pagination: false,
          where: { id: { in: ids } },
        })
      : { docs: [] };
  return new Map(docs.map((doc) => [doc.id, doc]));
}

/**
 * Fills in what `maxDepth` leaves as numeric ids on a card's references: a
 * joined match's teams, then every picture (a reference's own and a match's
 * two crests). Edits the references in place, and passes over a relation left
 * as an id or emptied by a deleted reference.
 */
export async function hydrateReferenceImages(
  payload: Payload,
  relations: (Activity["reference"] | null | undefined)[]
): Promise<void> {
  const references = relations.filter(isReference);
  const matches = references.filter(({ type }) => type === "match");
  const teams = await findByIds(
    payload,
    "references",
    matches.flatMap(({ away, home }) => [away, home])
  );
  for (const match of matches) {
    match.home = isId(match.home) ? teams.get(match.home) : match.home;
    match.away = isId(match.away) ? teams.get(match.away) : match.away;
  }

  const pictured = [
    ...references,
    ...matches.flatMap(({ away, home }) => [away, home]).filter(isReference),
  ];
  const media = await findByIds(
    payload,
    "media",
    pictured.map(({ image }) => image)
  );
  for (const item of pictured) {
    item.image = isId(item.image) ? media.get(item.image) : item.image;
  }
}
