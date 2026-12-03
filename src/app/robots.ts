import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { getCanonicalSiteOrigin } from "@/utilities/site-config";

/* biome-ignore lint/suspicious/useAwait: async required by "use cache" directive */
export default async function robots(): Promise<MetadataRoute.Robots> {
  "use cache";
  cacheTag("robots");
  cacheLife("static");

  const siteUrl = getCanonicalSiteOrigin();
  const disallow = [
    "/api/",
    "/admin/",
    "/ai-docs",
    "/.well-known/ai-resources",
    "/playground",
    "/search?*",
    "/rafa/search?*",
    "/jess/search?*",
    "/vercel-blob-client-upload-route",
    "/private/",
    "/temp/",
    "/drafts/",
  ];

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow,
      },
      {
        userAgent: ["archive.org_bot", "ia_archiver", "Wayback"],
        allow: "/",
        disallow,
        crawlDelay: 10,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
