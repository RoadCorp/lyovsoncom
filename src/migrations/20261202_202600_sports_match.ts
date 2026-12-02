import type {
  MigrateDownArgs,
  MigrateUpArgs,
} from "@payloadcms/db-vercel-postgres";
import { sql } from "@payloadcms/db-vercel-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_references_status" AS ENUM('scheduled', 'live', 'final');
  CREATE TYPE "public"."enum__references_v_version_status" AS ENUM('scheduled', 'live', 'final');
  ALTER TYPE "public"."enum_references_type" ADD VALUE 'match' BEFORE 'other';
  ALTER TYPE "public"."enum__references_v_version_type" ADD VALUE 'match' BEFORE 'other';
  ALTER TABLE "references" ADD COLUMN "competition_id" integer;
  ALTER TABLE "references" ADD COLUMN "round" varchar;
  ALTER TABLE "references" ADD COLUMN "venue" varchar;
  ALTER TABLE "references" ADD COLUMN "home_id" integer;
  ALTER TABLE "references" ADD COLUMN "away_id" integer;
  ALTER TABLE "references" ADD COLUMN "kickoff" timestamp(3) with time zone;
  ALTER TABLE "references" ADD COLUMN "status" "enum_references_status";
  ALTER TABLE "references" ADD COLUMN "score_home" numeric;
  ALTER TABLE "references" ADD COLUMN "score_away" numeric;
  ALTER TABLE "_references_v" ADD COLUMN "version_competition_id" integer;
  ALTER TABLE "_references_v" ADD COLUMN "version_round" varchar;
  ALTER TABLE "_references_v" ADD COLUMN "version_venue" varchar;
  ALTER TABLE "_references_v" ADD COLUMN "version_home_id" integer;
  ALTER TABLE "_references_v" ADD COLUMN "version_away_id" integer;
  ALTER TABLE "_references_v" ADD COLUMN "version_kickoff" timestamp(3) with time zone;
  ALTER TABLE "_references_v" ADD COLUMN "version_status" "enum__references_v_version_status";
  ALTER TABLE "_references_v" ADD COLUMN "version_score_home" numeric;
  ALTER TABLE "_references_v" ADD COLUMN "version_score_away" numeric;
  ALTER TABLE "references" ADD CONSTRAINT "references_competition_id_references_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."references"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "references" ADD CONSTRAINT "references_home_id_references_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."references"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "references" ADD CONSTRAINT "references_away_id_references_id_fk" FOREIGN KEY ("away_id") REFERENCES "public"."references"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_references_v" ADD CONSTRAINT "_references_v_version_competition_id_references_id_fk" FOREIGN KEY ("version_competition_id") REFERENCES "public"."references"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_references_v" ADD CONSTRAINT "_references_v_version_home_id_references_id_fk" FOREIGN KEY ("version_home_id") REFERENCES "public"."references"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_references_v" ADD CONSTRAINT "_references_v_version_away_id_references_id_fk" FOREIGN KEY ("version_away_id") REFERENCES "public"."references"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "references_competition_idx" ON "references" USING btree ("competition_id");
  CREATE INDEX "references_home_idx" ON "references" USING btree ("home_id");
  CREATE INDEX "references_away_idx" ON "references" USING btree ("away_id");
  CREATE INDEX "_references_v_version_version_competition_idx" ON "_references_v" USING btree ("version_competition_id");
  CREATE INDEX "_references_v_version_version_home_idx" ON "_references_v" USING btree ("version_home_id");
  CREATE INDEX "_references_v_version_version_away_idx" ON "_references_v" USING btree ("version_away_id");`);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "references" DROP CONSTRAINT "references_competition_id_references_id_fk";
  
  ALTER TABLE "references" DROP CONSTRAINT "references_home_id_references_id_fk";
  
  ALTER TABLE "references" DROP CONSTRAINT "references_away_id_references_id_fk";
  
  ALTER TABLE "_references_v" DROP CONSTRAINT "_references_v_version_competition_id_references_id_fk";
  
  ALTER TABLE "_references_v" DROP CONSTRAINT "_references_v_version_home_id_references_id_fk";
  
  ALTER TABLE "_references_v" DROP CONSTRAINT "_references_v_version_away_id_references_id_fk";
  
  ALTER TABLE "references" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_references_type";
  CREATE TYPE "public"."enum_references_type" AS ENUM('book', 'movie', 'tvShow', 'videoGame', 'music', 'podcast', 'series', 'person', 'organization', 'course', 'software', 'other');
  ALTER TABLE "references" ALTER COLUMN "type" SET DATA TYPE "public"."enum_references_type" USING "type"::"public"."enum_references_type";
  ALTER TABLE "_references_v" ALTER COLUMN "version_type" SET DATA TYPE text;
  DROP TYPE "public"."enum__references_v_version_type";
  CREATE TYPE "public"."enum__references_v_version_type" AS ENUM('book', 'movie', 'tvShow', 'videoGame', 'music', 'podcast', 'series', 'person', 'organization', 'course', 'software', 'other');
  ALTER TABLE "_references_v" ALTER COLUMN "version_type" SET DATA TYPE "public"."enum__references_v_version_type" USING "version_type"::"public"."enum__references_v_version_type";
  DROP INDEX "references_competition_idx";
  DROP INDEX "references_home_idx";
  DROP INDEX "references_away_idx";
  DROP INDEX "_references_v_version_version_competition_idx";
  DROP INDEX "_references_v_version_version_home_idx";
  DROP INDEX "_references_v_version_version_away_idx";
  ALTER TABLE "references" DROP COLUMN "competition_id";
  ALTER TABLE "references" DROP COLUMN "round";
  ALTER TABLE "references" DROP COLUMN "venue";
  ALTER TABLE "references" DROP COLUMN "home_id";
  ALTER TABLE "references" DROP COLUMN "away_id";
  ALTER TABLE "references" DROP COLUMN "kickoff";
  ALTER TABLE "references" DROP COLUMN "status";
  ALTER TABLE "references" DROP COLUMN "score_home";
  ALTER TABLE "references" DROP COLUMN "score_away";
  ALTER TABLE "_references_v" DROP COLUMN "version_competition_id";
  ALTER TABLE "_references_v" DROP COLUMN "version_round";
  ALTER TABLE "_references_v" DROP COLUMN "version_venue";
  ALTER TABLE "_references_v" DROP COLUMN "version_home_id";
  ALTER TABLE "_references_v" DROP COLUMN "version_away_id";
  ALTER TABLE "_references_v" DROP COLUMN "version_kickoff";
  ALTER TABLE "_references_v" DROP COLUMN "version_status";
  ALTER TABLE "_references_v" DROP COLUMN "version_score_home";
  ALTER TABLE "_references_v" DROP COLUMN "version_score_away";
  DROP TYPE "public"."enum_references_status";
  DROP TYPE "public"."enum__references_v_version_status";`);
}
