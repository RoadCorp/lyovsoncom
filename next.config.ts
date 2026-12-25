import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import redirects from "./redirects.js";
import { getRuntimeSiteOrigin } from "./src/utilities/site-config";

// Image quality presets for Next.js Image Optimization
// 75 is the next/image default; cards request 80.
const IMAGE_QUALITIES: number[] = [75, 80];
// An image with a px `sizes` lists every width here in its srcset, twice when
// it has a mat, so each one costs page weight on every card. These cover the
// three slots (Media/image-sizes.ts) at 1x, 2x and 3x: 120px takes 128, 256
// and 400; 400px takes 400, 828 and 1200; 816px takes 828 and 1920.
const THUMBNAIL_WIDTHS: number[] = [128, 256];
// 1200 is also the width share images ask for (seo-metadata.ts).
const IMAGE_WIDTHS: number[] = [400, 828, 1200, 1920];

const NEXT_PUBLIC_SERVER_URL = getRuntimeSiteOrigin();
const VERCEL_BLOB_STORE_ID = process.env.BLOB_READ_WRITE_TOKEN?.match(
  /^vercel_blob_rw_(?<storeId>[a-z\d]+)_[a-z\d]+$/iu
)?.[1]?.toLowerCase();
const VERCEL_BLOB_HOST = VERCEL_BLOB_STORE_ID
  ? `${VERCEL_BLOB_STORE_ID}.public.blob.vercel-storage.com`
  : null;
const VERCEL_BLOB_CSP_SOURCE = VERCEL_BLOB_HOST
  ? `https://${VERCEL_BLOB_HOST}`
  : null;

const IS_VERCEL_DEPLOYMENT =
  process.env.VERCEL === "1" ||
  Boolean(process.env.VERCEL_ENV) ||
  Boolean(process.env.VERCEL_URL);

const nextConfig: NextConfig = {
  // AGENTS.md is maintained by hand; stop `next dev` from rewriting it.
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  typedRoutes: true,
  images: {
    remotePatterns: [
      ...[NEXT_PUBLIC_SERVER_URL].map((item) => {
        const url = new URL(item);

        return {
          hostname: url.hostname,
          protocol: url.protocol.replace(":", "") as "https" | "http",
        };
      }),
      {
        hostname: "img.youtube.com",
        protocol: "https",
      },
      {
        hostname: "i.ytimg.com",
        protocol: "https",
      },
      ...(process.env.NODE_ENV === "production"
        ? []
        : [{ hostname: "localhost", protocol: "http" as const }]),
      ...(VERCEL_BLOB_HOST
        ? [
            {
              hostname: VERCEL_BLOB_HOST,
              protocol: "https" as const,
            },
          ]
        : []),
    ],
    // Add quality configuration to fix Next.js 16 warnings
    qualities: IMAGE_QUALITIES,
    // AVIF first: typically 30-50% smaller than WebP. The slower first encode
    // is paid once per variant, which is then cached for 30 days.
    formats: ["image/avif", "image/webp"],
    deviceSizes: IMAGE_WIDTHS,
    imageSizes: THUMBNAIL_WIDTHS,
    // Blob uploads are immutable (a re-upload gets a new name), so optimized
    // variants can be cached for 30 days.
    minimumCacheTTL: 2_592_000,
  },
  reactStrictMode: true,
  redirects,
  async headers() {
    const contentSecurityPolicy = [
      "default-src 'self'",
      // React's development build and Turbopack HMR evaluate code, so eval
      // is allowed in development only.
      `script-src 'self' 'unsafe-inline'${
        process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""
      } *.vercel-scripts.com`,
      "style-src 'self' 'unsafe-inline' fonts.googleapis.com",
      "font-src 'self' fonts.gstatic.com data:",
      [
        "img-src 'self' data: blob: *.vercel-insights.com *.giphy.com i.ytimg.com img.youtube.com",
        // Reference catalog thumbnails in the admin search; Open Library and
        // the Cover Art Archive redirect to archive.org.
        "covers.openlibrary.org coverartarchive.org archive.org *.archive.org image.tmdb.org images.igdb.com *.mzstatic.com",
        VERCEL_BLOB_CSP_SOURCE,
      ]
        .filter(Boolean)
        .join(" "),
      ["media-src 'self' blob: *.giphy.com", VERCEL_BLOB_CSP_SOURCE]
        .filter(Boolean)
        .join(" "),
      "connect-src 'self' api.giphy.com *.vercel-insights.com vitals.vercel-insights.com",
      "frame-src 'self' www.youtube-nocookie.com",
      "worker-src 'self' blob:",
      "child-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
      ...(IS_VERCEL_DEPLOYMENT ? ["upgrade-insecure-requests"] : []),
    ].join("; ");

    const commonHeaders = [
      {
        key: "Content-Security-Policy",
        value: contentSecurityPolicy,
      },
      {
        key: "X-Frame-Options",
        value: "SAMEORIGIN",
      },
      {
        key: "X-Content-Type-Options",
        value: "nosniff",
      },
      ...(IS_VERCEL_DEPLOYMENT
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=31536000; includeSubDomains",
            },
          ]
        : []),
      {
        key: "Cross-Origin-Opener-Policy",
        value: "same-origin-allow-popups",
      },
      {
        key: "Referrer-Policy",
        value: "origin-when-cross-origin",
      },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
    ];

    return await Promise.resolve([
      {
        source: "/api/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive",
          },
        ],
      },
      {
        source: "/:path*",
        headers: commonHeaders,
      },
    ]);
  },
  reactCompiler: true,
  cacheLife: {
    static: {
      stale: 86_400, // 24 hours stale - rarely-changing taxonomy data
      revalidate: 172_800, // 48 hours revalidate
      expire: 604_800, // 7 days max
    },
    homepage: {
      stale: 3600, // 1 hour client; tags refresh on publish, 7 days/30 days as a backstop
      revalidate: 604_800,
      expire: 2_592_000,
    },
    feed: {
      stale: 3600, // 1 hour client; tags refresh on publish, 7 days/30 days as a backstop
      revalidate: 604_800,
      expire: 2_592_000,
    },
    posts: {
      stale: 3600, // 1 hour client; tags refresh on publish, 7 days/30 days as a backstop
      revalidate: 604_800,
      expire: 2_592_000,
    },
    activities: {
      stale: 3600, // 1 hour client; tags refresh on publish, 7 days/30 days as a backstop
      revalidate: 604_800,
      expire: 2_592_000,
    },
    projects: {
      stale: 14_400, // 4 hours client; tags refresh on edit, 7 days/30 days as a backstop
      revalidate: 604_800,
      expire: 2_592_000,
    },
    topics: {
      stale: 14_400, // 4 hours client; tags refresh on edit, 7 days/30 days as a backstop
      revalidate: 604_800,
      expire: 2_592_000,
    },
    authors: {
      stale: 14_400, // 4 hours client; tags refresh on edit, 7 days/30 days as a backstop
      revalidate: 604_800,
      expire: 2_592_000,
    },
    sitemap: {
      stale: 14_400, // 4 hours client; tags refresh on publish, 7 days/30 days as a backstop
      revalidate: 604_800,
      expire: 2_592_000,
    },
    search: {
      stale: 1800, // 30 minutes stale
      revalidate: 3600, // 1 hour revalidate
      expire: 7200, // 2 hours max
    },
    rss: {
      stale: 14_400, // 4 hours client; tags refresh on publish, 7 days/30 days as a backstop
      revalidate: 604_800,
      expire: 2_592_000,
    },
  },
  logging: {
    browserToTerminal: true,
  },
  experimental: {
    exposeTestingApiInProductionBuild: process.env.NEXT_TEST_MODE === "1",
    cachedNavigations: true,
    // Needed when using multiple root layouts so unmatched routes don't fall back
    // to the default framework 404 metadata pipeline.
    globalNotFound: true,
    // Avoid scanning the entire 3,000+ icon barrel during dev/build.
    optimizePackageImports: ["simple-icons"],

    // Enable Turbopack file system caching for faster builds (stores compiler artifacts between runs)
    turbopackFileSystemCacheForDev: true,
  },
  turbopack: {
    resolveExtensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json"],
  },
};

const payloadConfig = withPayload(nextConfig);

export default {
  ...payloadConfig,
  // Payload asks browsers for their colour scheme on every route, and
  // Critical-CH makes Chromium restart a visitor's first request to send it.
  // Only the admin panel reads the hint, so only the admin panel asks.
  async headers() {
    const rules = (await payloadConfig.headers?.()) ?? [];
    return rules.map((rule) =>
      rule.headers.some(({ key }) => key === "Critical-CH")
        ? { ...rule, source: "/admin/:path*" }
        : rule
    );
  },
} satisfies NextConfig;
