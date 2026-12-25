// storage-adapter-import-placeholder

import path from "node:path";
import { fileURLToPath } from "node:url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { resendAdapter } from "@payloadcms/email-resend";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import { sharpTransformer } from "@payloadcms/transformer-sharp";
import { sql } from "drizzle-orm";
import { varchar } from "drizzle-orm/pg-core";
import { buildConfig } from "payload";
import sharp from "sharp"; // sharp-import
import { Activities } from "@/collections/Activities";
import { Agents } from "@/collections/Agents";
import { Lyovsons } from "@/collections/Lyovsons";
import { Media } from "@/collections/Media";
import { Posts } from "@/collections/Posts";
import { Projects } from "@/collections/Projects";
import { References } from "@/collections/References";
import { Topics } from "@/collections/Topics";
import { tsvector } from "@/db/custom-types";
import { defaultLexical } from "@/fields/default-lexical";
import { mcp } from "@/plugins/mcp";
import { getServerSideURL } from "@/utilities/get-url";
import { resolvePostgresConnectionString } from "@/utilities/postgres-url";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const DEV_POOL_MAX = 3;
// Neon pooled (pgbouncer) endpoint: a few connections per instance let
// parallel queries in one request and concurrent requests run together.
const PROD_POOL_MAX = 5;

export default buildConfig({
  // Development optimizations
  debug: process.env.NODE_ENV === "development",

  // Skip heavy operations in development
  onInit: (payload) => {
    if (process.env.NODE_ENV === "development") {
      payload.logger.info("🚀 Payload CMS initialized in development mode");
    }
  },

  admin: {
    importMap: {
      baseDir: path.resolve(dirname),
    },
    user: Lyovsons.slug,
    // Payload 4 defaults to Gravatar, which the CSP blocks and which sends
    // a hash of each editor's email to a third party.
    avatar: "default",
    meta: {
      titleSuffix: " — Lyóvson.com",
      icons: [
        { rel: "icon", type: "image/svg+xml", url: "/icon.svg" },
        { rel: "icon", type: "image/x-icon", url: "/favicon.ico" },
        {
          rel: "icon",
          type: "image/png",
          sizes: "32x32",
          url: "/favicon-32x32.png",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "16x16",
          url: "/favicon-16x16.png",
        },
        {
          rel: "apple-touch-icon",
          type: "image/png",
          url: "/apple-touch-icon.png",
        },
      ],
    },
    components: {
      graphics: {
        Icon: "@/components/admin/icon",
        Logo: "@/components/admin/logo",
      },
      afterLogin: ["@/components/admin/login-text"],
      afterNavLinks: ["@/components/admin/view-site-link"],
    },
    // What is unfinished and what came last, not a second sidebar. Applies
    // until an editor arranges a dashboard of their own. Opening a create
    // page autosaves an empty draft, so each list asks for a name.
    dashboard: {
      widgets: [
        {
          slug: "start",
          Component: "@/components/admin/start-widget#StartWidget",
          label: "Start something",
        },
      ],
      defaultLayout: [
        { widgetSlug: "welcome", width: "full" },
        { widgetSlug: "start", width: "full" },
        {
          widgetSlug: "collection-query",
          width: "small",
          data: {
            title: "Drafts",
            relatedCollection: "posts",
            where: {
              and: [
                { _status: { equals: "draft" } },
                { title: { exists: true } },
              ],
            },
            sortField: "updatedAt",
            sortDirection: "desc",
            limit: 5,
          },
        },
        {
          widgetSlug: "collection-query",
          width: "small",
          data: {
            title: "In progress",
            relatedCollection: "activities",
            where: {
              and: [
                { reference: { exists: true } },
                { finishedAt: { exists: false } },
                { abandoned: { not_equals: true } },
              ],
            },
            sortField: "startedAt",
            sortDirection: "desc",
            limit: 5,
          },
        },
        {
          widgetSlug: "collection-query",
          width: "small",
          data: {
            title: "Last logged",
            relatedCollection: "activities",
            where: { reference: { exists: true } },
            sortField: "createdAt",
            sortDirection: "desc",
            limit: 5,
          },
        },
        { widgetSlug: "activity", width: "full" },
      ],
    },
    livePreview: {
      breakpoints: [
        {
          label: "Mobile",
          name: "mobile",
          width: 375,
          height: 667,
        },
        {
          label: "Tablet",
          name: "tablet",
          width: 768,
          height: 1024,
        },
        {
          label: "Desktop",
          name: "desktop",
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  // This config helps us configure global or default features that the other editors can inherit
  editor: defaultLexical,
  db: postgresAdapter({
    // Development schema push is opt-in so a shared or production database is
    // never altered by `next dev`. Use migrations, or PAYLOAD_DB_PUSH=true on
    // a disposable database.
    push: process.env.PAYLOAD_DB_PUSH === "true",
    pool: {
      connectionString: resolvePostgresConnectionString(
        process.env.POSTGRES_URL || ""
      ),
      // Optimized settings for faster schema introspection
      max: process.env.NODE_ENV === "production" ? PROD_POOL_MAX : DEV_POOL_MAX,
      min: 0, // No minimum connections
      idleTimeoutMillis: 10_000, // Faster idle timeout (10s)
      connectionTimeoutMillis: 15_000, // Slightly reduce timeout (15s)
      allowExitOnIdle: true, // Allow process to exit when idle
    },
    // Critical: Filter out PostgreSQL extension objects to prevent Drizzle from trying to manage them
    tablesFilter: [
      // Exclude pg_stat_statements extension objects using negation
      "!pg_stat_statements",
      "!pg_stat_statements_info",

      // Exclude pgvector extension functions (they appear as tables in introspection)
      "!vector_*",
      "!halfvec_*",
      "!sparsevec_*",
      "!array_to_vector",
      "!cosine_distance",
      "!inner_product",
      "!l2_distance",
      "!l1_distance",
      "!hamming_distance",
      "!jaccard_distance",

      // Include all other tables with wildcard
      "*",
    ],
    // Use afterSchemaInit to extend schema with custom columns (official Payload pattern)
    afterSchemaInit: [
      ({ schema, extendTable }) => {
        // Add content_text column to store extracted plain text from Lexical content
        // This is populated via Payload hook (see Posts collection)
        // Add tsvector column for hybrid full-text search
        // This prevents Drizzle from deleting the column while allowing schema push
        extendTable({
          table: schema.tables.posts,
          columns: {
            content_text: varchar("content_text"),
            search_vector: tsvector("search_vector")
              .notNull()
              .generatedAlwaysAs(
                () =>
                  sql`to_tsvector('english',
                    coalesce(${schema.tables.posts.title}, '') || ' ' ||
                    coalesce(${schema.tables.posts.description}, '') || ' ' ||
                    coalesce(${schema.tables.posts.content_text}, '')
                  )`
              ),
          },
        });

        // Add search columns for Activities
        extendTable({
          table: schema.tables.activities,
          columns: {
            content_text: varchar("content_text"),
            search_vector: tsvector("search_vector")
              .notNull()
              .generatedAlwaysAs(
                () =>
                  sql`to_tsvector('english',
                    coalesce(${schema.tables.activities.content_text}, '')
                  )`
              ),
          },
        });

        return schema;
      },
    ],
  }),
  collections: [
    Posts,
    Media,
    Topics,
    Projects,
    Lyovsons,
    Agents,
    References,
    Activities,
  ],
  cors: [getServerSideURL()].filter(Boolean),
  globals: [],
  plugins: [mcp],
  // The admin and site use REST and the local API only.
  graphQL: { disable: true },
  // Cap relationship population for every API request (the site uses <= 2).
  maxDepth: 2,
  email: resendAdapter({
    defaultFromAddress: "notifications@mail.lyovson.com",
    defaultFromName: "Lyovsons",
    apiKey: process.env.RESEND_API_KEY || "",
  }),
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  upload: {
    transformers: [
      sharpTransformer({
        sharp,
        collections: {
          media: {
            variants: [
              {
                name: "thumbnail",
                width: 300,
              },
            ],
          },
        },
      }),
    ],
  },
  storage: [
    vercelBlobStorage({
      collections: {
        media: {
          disablePayloadAccessControl: true,
        },
      },
      token: process.env.BLOB_READ_WRITE_TOKEN || "",
    }),
  ],
});
