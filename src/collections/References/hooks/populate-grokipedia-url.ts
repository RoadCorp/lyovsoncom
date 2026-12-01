import type { CollectionBeforeValidateHook } from "payload";
import { buildGrokipediaUrl } from "@/utilities/grokipedia";
import { getWikidataEnwikiTitle } from "../catalog/wikidata";

const WIKIDATA_ID = /^Q\d+$/u;

/**
 * Fills `grokipediaUrl` automatically on create when the caller didn't supply
 * one (or explicitly pass `null`), preferring the Wikidata item's English
 * Wikipedia article title and falling back to the reference's own title.
 * Updates are left untouched so editors can edit or clear the link freely.
 */
export const populateGrokipediaUrlHook: CollectionBeforeValidateHook = async ({
  data,
  operation,
}) => {
  if (operation !== "create" || !data) {
    return data;
  }

  // Respect an explicit URL or an explicit `null` (opt-out).
  if (data.grokipediaUrl !== undefined && data.grokipediaUrl !== "") {
    return data;
  }

  const wikidataId =
    typeof data.wikidataId === "string" && WIKIDATA_ID.test(data.wikidataId)
      ? data.wikidataId
      : null;

  const enwikiTitle = wikidataId
    ? await getWikidataEnwikiTitle(wikidataId).catch(() => undefined)
    : undefined;

  const fallbackTitle = typeof data.title === "string" ? data.title : null;
  const generated = buildGrokipediaUrl(enwikiTitle ?? fallbackTitle);

  if (generated) {
    data.grokipediaUrl = generated;
  }

  return data;
};
