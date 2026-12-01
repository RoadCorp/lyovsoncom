import type {
  MigrateDownArgs,
  MigrateUpArgs,
} from "@payloadcms/db-vercel-postgres";
import { sql } from "@payloadcms/db-vercel-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "references" ADD COLUMN "grokipedia_url" varchar;
  ALTER TABLE "_references_v" ADD COLUMN "version_grokipedia_url" varchar;`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "references" DROP COLUMN "grokipedia_url";
  ALTER TABLE "_references_v" DROP COLUMN "version_grokipedia_url";`);
}
