import type {
  MigrateDownArgs,
  MigrateUpArgs,
} from "@payloadcms/db-vercel-postgres";
import { sql } from "@payloadcms/db-vercel-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_references_type" ADD VALUE 'place' BEFORE 'other';
  ALTER TYPE "public"."enum_references_type" ADD VALUE 'event' BEFORE 'other';
  ALTER TYPE "public"."enum_references_type" ADD VALUE 'article' BEFORE 'other';
  ALTER TYPE "public"."enum_references_type" ADD VALUE 'video' BEFORE 'other';
  ALTER TYPE "public"."enum__references_v_version_type" ADD VALUE 'place' BEFORE 'other';
  ALTER TYPE "public"."enum__references_v_version_type" ADD VALUE 'event' BEFORE 'other';
  ALTER TYPE "public"."enum__references_v_version_type" ADD VALUE 'article' BEFORE 'other';
  ALTER TYPE "public"."enum__references_v_version_type" ADD VALUE 'video' BEFORE 'other';
  ALTER TABLE "references" ADD COLUMN "location" varchar;
  ALTER TABLE "_references_v" ADD COLUMN "version_location" varchar;
  ALTER TABLE "activities" ADD COLUMN "context" varchar;
  ALTER TABLE "_activities_v" ADD COLUMN "version_context" varchar;`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "references" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_references_type";
  CREATE TYPE "public"."enum_references_type" AS ENUM('book', 'movie', 'tvShow', 'videoGame', 'music', 'podcast', 'series', 'person', 'organization', 'course', 'software', 'match', 'other');
  ALTER TABLE "references" ALTER COLUMN "type" SET DATA TYPE "public"."enum_references_type" USING "type"::"public"."enum_references_type";
  ALTER TABLE "_references_v" ALTER COLUMN "version_type" SET DATA TYPE text;
  DROP TYPE "public"."enum__references_v_version_type";
  CREATE TYPE "public"."enum__references_v_version_type" AS ENUM('book', 'movie', 'tvShow', 'videoGame', 'music', 'podcast', 'series', 'person', 'organization', 'course', 'software', 'match', 'other');
  ALTER TABLE "_references_v" ALTER COLUMN "version_type" SET DATA TYPE "public"."enum__references_v_version_type" USING "version_type"::"public"."enum__references_v_version_type";
  ALTER TABLE "references" DROP COLUMN "location";
  ALTER TABLE "_references_v" DROP COLUMN "version_location";
  ALTER TABLE "activities" DROP COLUMN "context";
  ALTER TABLE "_activities_v" DROP COLUMN "version_context";`);
}
