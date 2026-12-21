/**
 * Mirror existing embedding and recommendation fields from `posts` and
 * `activities` onto their `latest = true` version rows (`_posts_v` /
 * `_activities_v`) when historical direct table writes left them out of sync.
 *
 * Dry run:  pnpm payload run scripts/backfill-embedding-versions.ts
 * Write:    BACKFILL_WRITE=1 pnpm payload run scripts/backfill-embedding-versions.ts
 *
 * Zero paid API calls; updates only `_<collection>_v` where `latest = true`
 * without creating new versions or changing `updated_at`.
 */
import configPromise from "@payload-config";
import { and, eq } from "@payloadcms/db-postgres/drizzle";
import { getPayload } from "payload";
import {
  EMBEDDABLE,
  EMBEDDABLE_COLLECTIONS,
  syncLatestVersionFields,
} from "@/utilities/generate-embedding-helpers";

const write = process.env.BACKFILL_WRITE === "1";

const EMBEDDING_COLUMNS = [
  "embedding_vector",
  "embedding_model",
  "embedding_dimensions",
  "embedding_generated_at",
  "embedding_text_hash",
] as const;

function normalizeForCompare(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return JSON.stringify(value ?? null);
}

function collectDriftedFields(
  row: Record<string, unknown>,
  columns: readonly string[]
): Record<string, unknown> {
  const drifted: Record<string, unknown> = {};
  for (const column of columns) {
    const mainValue = row[column];
    if (mainValue == null) {
      continue;
    }
    const versionValue = row[`version_${column}`];
    if (normalizeForCompare(mainValue) !== normalizeForCompare(versionValue)) {
      drifted[column] = mainValue;
    }
  }
  return drifted;
}

const payload = await getPayload({ config: await configPromise });

for (const collection of EMBEDDABLE_COLLECTIONS) {
  const table = payload.db.tables[collection];
  const versionTable = payload.db.tables[`_${collection}_v`];
  if (!(table && versionTable)) {
    continue;
  }

  const recColumn = EMBEDDABLE[collection].recommendations?.column;
  const columns: readonly string[] = recColumn
    ? [...EMBEDDING_COLUMNS, recColumn]
    : EMBEDDING_COLUMNS;

  const selection: Record<string, unknown> = { id: table.id };
  for (const column of columns) {
    selection[column] = table[column];
    selection[`version_${column}`] = versionTable[`version_${column}`];
  }

  const rows = (await payload.db.drizzle
    .select(selection as never)
    .from(table)
    .innerJoin(
      versionTable,
      and(eq(versionTable.parent, table.id), eq(versionTable.latest, true))
    )) as Record<string, unknown>[];

  let driftedCount = 0;

  for (const row of rows) {
    const drifted = collectDriftedFields(row, columns);
    const driftedKeys = Object.keys(drifted);
    if (driftedKeys.length === 0) {
      continue;
    }

    driftedCount += 1;
    const id = Number(row.id);

    payload.logger.info({
      msg: write
        ? "embedding_version.synced"
        : "embedding_version.dry_run_drift",
      collection,
      id,
      fields: driftedKeys,
    });

    if (write) {
      await syncLatestVersionFields(payload, collection, id, drifted);
    }
  }

  payload.logger.info({
    msg: "embedding_version.backfill_summary",
    collection,
    mode: write ? "write" : "dry-run",
    checked: rows.length,
    drifted: driftedCount,
  });
}

await payload.destroy?.();
process.exit(0);
