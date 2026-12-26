import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import { CollectionArchive } from "@/components/CollectionArchive";
import { GridCardArchiveTitle, GridCardPostLedger } from "@/components/grid";
import { JsonLd } from "@/components/json-ld";
import { Pagination } from "@/components/Pagination";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import { POSTS_PER_PAGE } from "@/utilities/archive";
import { generateCollectionPageSchema } from "@/utilities/generate-json-ld";
import { getLatestPosts, getPostTypeCounts } from "@/utilities/get-post";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import {
  absoluteUrl,
  postsPageRoute,
  postsRoute,
  postUrl,
} from "@/utilities/routes";
import {
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

export const prefetch = "partial";

async function PostsContent() {
  const [response, counts] = await Promise.all([
    getLatestPosts(POSTS_PER_PAGE),
    getPostTypeCounts(),
  ]);

  if (!response) {
    return notFound();
  }

  const { docs, page, totalDocs, totalPages } = response;

  const collectionPageSchema = generateCollectionPageSchema({
    name: "Posts & Articles",
    description:
      "Browse all posts and articles covering programming, design, philosophy, technology, and creative projects.",
    url: absoluteUrl(postsRoute()),
    itemCount: totalDocs,
    items: docs
      .filter((post) => post.slug)
      .map((post) => ({ url: postUrl(post.slug as string) })),
  });

  return (
    <>
      <JsonLd data={collectionPageSchema} />
      <GridCardArchiveTitle
        description="Essays, reviews and notes on programming, design, philosophy and the things we make."
        eyebrow="Archive"
        status={`${totalDocs} ${totalDocs === 1 ? "post" : "posts"}`}
        title="Posts & Articles"
      />
      <GridCardPostLedger counts={counts} />
      <CollectionArchive lead={true} posts={docs} />
      {totalPages > 1 && page ? (
        <Pagination
          getPageHref={(pageNumber) => postsPageRoute(pageNumber)}
          page={page}
          totalPages={totalPages}
        />
      ) : null}
    </>
  );
}

export default function Page() {
  return (
    <PublicPageBoundary skeleton="listing">
      <PostsContent />
    </PublicPageBoundary>
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "All Posts & Articles",
    description:
      "Browse all posts and articles from Lyóvson.com covering programming, design, philosophy, technology, and creative projects by Rafa and Jess Lyóvson.",
    canonicalPath: postsRoute(),
    keywords: [
      "blog posts",
      "articles",
      "programming",
      "design",
      "philosophy",
      "technology",
      "Rafa Lyovson",
      "Jess Lyovson",
    ],
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow: "Archive",
        title: "Posts & Articles",
        meta: "Writing, essays, and reviews by Rafa & Jess Lyóvson",
      }),
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      alt: "All Posts & Articles",
    },
    other: {
      "article:section": "Blog",
      "article:author": "Rafa Lyóvson, Jess Lyóvson",
    },
  }),
};
