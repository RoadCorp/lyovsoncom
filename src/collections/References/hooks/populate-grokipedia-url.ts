import type { CollectionBeforeValidateHook } from "payload";
import { resolveVerifiedGrokipediaUrl } from "@/utilities/grokipedia";
import { getWikidataEnwikiTitle } from "../catalog/wikidata";

const WIKIDATA_ID = /^Q\d+$/u;

/**
 * Fills `grokipediaUrl` automatically on create — or on update when a
 * `wikidataId` is attached for the first time to a reference with no
 * Grokipedia link — by resolving Wikidata's English Wikipedia sitelink and
 * verifying HTTP 200 on grokipedia.com. Explicit URLs, explicit `null`
 * opt-outs, and manual edits/clears on already-linked references are never
 * overwritten.
 */
export const populateGrokipediaUrlHook: CollectionBeforeValidateHook = async ({
  context,
  data,
  operation,
  originalDoc,
}) => {
  if (!data || context?.skipGrokipediaLookup) {
    return data;
  }

  const isCreate = operation === "create";
  const isFirstWikidataLink =
    operation === "update" &&
    !originalDoc?.wikidataId &&
    !originalDoc?.grokipediaUrl;

  if (!(isCreate || isFirstWikidataLink)) {
    return data;
  }

  // On create, respect an explicit URL or an explicit `null` (opt-out).
  // On a first-time Wikidata link update, Admin submits the stored `null`
  // alongside the new `wikidataId`, so fill whenever no URL was supplied.
  if (
    isCreate
      ? data.grokipediaUrl !== undefined && data.grokipediaUrl !== ""
      : Boolean(data.grokipediaUrl)
  ) {
    return data;
  }

  const wikidataId =
    typeof data.wikidataId === "string" && WIKIDATA_ID.test(data.wikidataId)
      ? data.wikidataId
      : null;

  if (!wikidataId) {
    return data;
  }

  const enwikiTitle = await getWikidataEnwikiTitle(wikidataId).catch(
    () => undefined
  );
  const verified = await resolveVerifiedGrokipediaUrl(enwikiTitle);

  if (verified) {
    data.grokipediaUrl = verified;
  }

  return data;
};
