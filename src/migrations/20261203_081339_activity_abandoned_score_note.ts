import type {
  MigrateDownArgs,
  MigrateUpArgs,
} from "@payloadcms/db-vercel-postgres";
import { sql } from "@payloadcms/db-vercel-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "references" ADD COLUMN "score_note" varchar;
  ALTER TABLE "_references_v" ADD COLUMN "version_score_note" varchar;
  ALTER TABLE "activities" ADD COLUMN "abandoned" boolean DEFAULT false;
  ALTER TABLE "_activities_v" ADD COLUMN "version_abandoned" boolean DEFAULT false;`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "references" DROP COLUMN "score_note";
  ALTER TABLE "_references_v" DROP COLUMN "version_score_note";
  ALTER TABLE "activities" DROP COLUMN "abandoned";
  ALTER TABLE "_activities_v" DROP COLUMN "version_abandoned";`);
}
