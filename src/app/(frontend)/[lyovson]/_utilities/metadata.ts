import type { Metadata } from "next";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import {
  buildNotFoundMetadata,
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

interface LyovsonMetadataOptions {
  canonicalPath: string;
  description: string;
  nextPath?: string;
  openGraphType?: "website" | "profile";
  prevPath?: string;
  profile?: {
    firstName?: string;
    lastName?: string;
    username?: string;
  };
  robots?: Metadata["robots"];
  title: string;
  twitterCard?: "summary" | "summary_large_image";
}

export function buildLyovsonMetadata({
  canonicalPath,
  description,
  nextPath,
  openGraphType = "website",
  prevPath,
  profile,
  robots,
  title,
  twitterCard = "summary_large_image",
}: LyovsonMetadataOptions): Metadata {
  const eyebrow = openGraphType === "profile" ? "Profile" : "Personal Archive";
  const meta = profile?.username
    ? `@${profile.username} · Lyóvson.com`
    : "Rafa & Jess Lyóvson";

  return buildSeoMetadata({
    title,
    description,
    canonicalPath,
    nextPath,
    prevPath,
    openGraphType,
    profile,
    robots,
    twitterCard,
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow,
        title,
        meta,
      }),
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      alt: title,
    },
  });
}

export function buildLyovsonNotFoundMetadata(): Metadata {
  return buildNotFoundMetadata();
}
