/**
 * Backfill verified Grokipedia URLs on existing references that have a
 * `wikidataId` and no `grokipediaUrl` yet. Uses Wikidata's 50-id batch API for
 * `enwiki` sitelinks and verifies each candidate with a polite HEAD request
 * before storing it.
 *
 * Dry run:  pnpm payload run scripts/backfill-reference-grokipedia.ts
 * Write:    GROKIPEDIA_WRITE=1 pnpm payload run scripts/backfill-reference-grokipedia.ts
 *
 * Writes skip cache invalidation; redeploy or revalidate the references tag after.
 */
import configPromise from "@payload-config";
import { getPayload } from "payload";
import { getWikidataEnwikiTitles } from "@/collections/References/catalog/wikidata";
import { resolveVerifiedGrokipediaUrl } from "@/utilities/grokipedia";

const write = process.env.GROKIPEDIA_WRITE === "1";
const PROBE_DELAY_MS = 150;

const delay = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

const payload = await getPayload({ config: await configPromise });

const { docs } = await payload.find({
  collection: "references",
  depth: 0,
  pagination: false,
  select: {
    grokipediaUrl: true,
    title: true,
    wikidataId: true,
  },
  where: {
    and: [
      { wikidataId: { exists: true } },
      {
        or: [
          { grokipediaUrl: { exists: false } },
          { grokipediaUrl: { equals: "" } },
        ],
      },
    ],
  },
});

const wikidataIds = docs
  .map((doc) => doc.wikidataId)
  .filter((id): id is string => Boolean(id));
const enwikiTitles = await getWikidataEnwikiTitles(wikidataIds);

let linked = 0;
let noEnwiki = 0;
let notFound = 0;

for (const doc of docs) {
  if (!doc.wikidataId) {
    continue;
  }
  const enwikiTitle = enwikiTitles.get(doc.wikidataId);
  if (!enwikiTitle) {
    noEnwiki += 1;
    continue;
  }

  const verifiedUrl = await resolveVerifiedGrokipediaUrl(enwikiTitle);
  await delay(PROBE_DELAY_MS);

  if (!verifiedUrl) {
    notFound += 1;
    payload.logger.info(`Unverified: ${doc.title} (${enwikiTitle})`);
    continue;
  }

  linked += 1;
  payload.logger.info(
    `${write ? "Linked" : "Would link"} ${doc.title} -> ${verifiedUrl}`
  );

  if (write) {
    try {
      await payload.update({
        collection: "references",
        id: doc.id,
        context: { skipRevalidation: true },
        data: { grokipediaUrl: verifiedUrl },
        overrideAccess: true,
      });
    } catch (error) {
      linked -= 1;
      payload.logger.error({ err: error, msg: `Skipped ${doc.title}` });
    }
  }
}

payload.logger.info(
  `${write ? "Linked" : "Would link"} ${linked} of ${docs.length} references (${noEnwiki} without enwiki sitelink, ${notFound} missing on Grokipedia)`
);
process.exit(0);
