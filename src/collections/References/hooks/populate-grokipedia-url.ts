import type { CollectionBeforeValidateHook } from "payload";
import { resolveVerifiedGrokipediaUrl } from "@/utilities/grokipedia";
import { getWikidataEnwikiTitle } from "../catalog/wikidata";

const WIKIDATA_ID = /^Q\d+$/u;

const normalizeEmpty = (value: unknown): unknown =>
  value === "" ? null : (value ?? null);

/**
 * Fills `grokipediaUrl` automatically on create — or on update when
 * `wikidataId` is newly linked or changed while `grokipediaUrl` is left
 * untouched — by resolving Wikidata's English Wikipedia sitelink and verifying
 * HTTP 200 on grokipedia.com. Explicit URLs, explicit `null` opt-outs on
 * create, and manual edits/clears are preserved; replacing a `wikidataId`
 * whose new item has no live Grokipedia page clears any stale prior link.
 */
export const populateGrokipediaUrlHook: CollectionBeforeValidateHook = async ({
  data,
  operation,
  originalDoc,
}) => {
  if (!data) {
    return data;
  }

  const nextWikidataId =
    typeof data.wikidataId === "string" && WIKIDATA_ID.test(data.wikidataId)
      ? data.wikidataId
      : null;

  if (!nextWikidataId) {
    return data;
  }

  const isCreate = operation === "create";
  const prevWikidataId =
    typeof originalDoc?.wikidataId === "string" ? originalDoc.wikidataId : null;
  const wikidataChanged =
    operation === "update" && nextWikidataId !== prevWikidataId;

  if (!(isCreate || wikidataChanged)) {
    return data;
  }

  if (isCreate) {
    // Respect an explicit URL or an explicit `null` (opt-out) on create.
    if (data.grokipediaUrl !== undefined && data.grokipediaUrl !== "") {
      return data;
    }
  } else {
    // On a Wikidata change, only re-resolve when the caller left grokipediaUrl
    // omitted or unchanged from the stored value (e.g. full Admin form submit).
    const prevGrokipediaUrl = normalizeEmpty(originalDoc?.grokipediaUrl);
    const grokipediaUntouched =
      data.grokipediaUrl === undefined ||
      normalizeEmpty(data.grokipediaUrl) === prevGrokipediaUrl;
    if (!grokipediaUntouched) {
      return data;
    }
  }

  const enwikiTitle = await getWikidataEnwikiTitle(nextWikidataId).catch(
    () => undefined
  );
  const verified = await resolveVerifiedGrokipediaUrl(enwikiTitle);

  if (verified) {
    data.grokipediaUrl = verified;
  } else if (wikidataChanged && originalDoc?.grokipediaUrl) {
    data.grokipediaUrl = null;
  }

  return data;
};
