import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { CollectionArchive } from "@/components/CollectionArchive";
import { GridCardArchiveTitle } from "@/components/grid";
import { JsonLd } from "@/components/json-ld";
import { Pagination } from "@/components/Pagination";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import type { Media, Topic } from "@/payload-types";
import { ensureStaticParams } from "@/utilities/ensure-static-params";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "@/utilities/generate-json-ld";
import { getAllTopics, getTopic } from "@/utilities/get-topic";
import { getTopicPosts } from "@/utilities/get-topic-posts";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import {
  absoluteUrl,
  homeRoute,
  postUrl,
  topicPageRoute,
  topicRoute,
  topicsRoute,
} from "@/utilities/routes";
import {
  buildNotFoundMetadata,
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

export const prefetch = "partial";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

type TopicWithSeo = Topic & {
  seo?: {
    title?: string | null;
    description?: string | null;
    image?: Media | number | null;
  };
};

export async function generateStaticParams() {
  "use cache";

  cacheTag("topics");
  cacheLife("static");

  const topicsResponse = await getAllTopics();

  return ensureStaticParams(
    topicsResponse.docs.map(({ slug }) => ({
      slug,
    })),
    { slug: "__placeholder__" }
  );
}

async function PageContent({ params: paramsPromise }: PageProps) {
  const { slug } = await paramsPromise;

  const [topic, response] = await Promise.all([
    getTopic(slug),
    getTopicPosts(slug),
  ]);
  if (!(topic && response)) {
    return notFound();
  }

  const topicName = topic.name || slug;
  const { docs: posts, page, totalDocs, totalPages } = response;

  const collectionPageSchema = generateCollectionPageSchema({
    name: topicName,
    description: topic.description || `Posts about ${topicName}`,
    url: absoluteUrl(topicRoute(slug)),
    itemCount: totalDocs,
    items: posts
      .filter((post) => post.slug)
      .map((post) => ({ url: postUrl(post.slug as string) })),
  });

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl(homeRoute()) },
    { name: "Topics", url: absoluteUrl(topicsRoute()) },
    { name: topicName },
  ]);

  return (
    <>
      <GridCardArchiveTitle
        back={{ href: topicsRoute(), label: "All topics" }}
        description={topic.description || undefined}
        eyebrow="Topic"
        status={`${totalDocs} ${totalDocs === 1 ? "post" : "posts"}`}
        title={topicName}
      />
      <JsonLd data={collectionPageSchema} />
      <JsonLd data={breadcrumbSchema} />
      <CollectionArchive lead={true} posts={posts} />
      {totalPages > 1 && page ? (
        <Pagination
          getPageHref={(pageNumber) => topicPageRoute(slug, pageNumber)}
          page={page}
          totalPages={totalPages}
        />
      ) : null}
    </>
  );
}

export async function generateMetadata({
  params: paramsPromise,
}: PageProps): Promise<Metadata> {
  const { slug } = await paramsPromise;

  const [topic, posts] = await Promise.all([
    getTopic(slug),
    getTopicPosts(slug),
  ]);

  if (!topic) {
    return buildNotFoundMetadata({
      title: "Topic Not Found",
      description: "The requested topic could not be found",
    });
  }
  const topicWithSeo = topic as TopicWithSeo;

  const topicName = topicWithSeo.seo?.title || topic.name || slug;
  const rawDescription =
    topicWithSeo.seo?.description?.trim() || topic.description?.trim() || "";
  const isTrivialDescription =
    !rawDescription ||
    rawDescription.toLowerCase() === topicName.trim().toLowerCase();
  const countSuffix = posts?.totalDocs
    ? ` (${posts.totalDocs} ${posts.totalDocs === 1 ? "post" : "posts"})`
    : "";
  const description = isTrivialDescription
    ? `Posts about ${topicName} by Rafa and Jess Lyóvson${countSuffix}.`
    : rawDescription;
  const seoImage =
    topicWithSeo.seo?.image && typeof topicWithSeo.seo.image === "object"
      ? (topicWithSeo.seo.image as Media)
      : null;

  return buildSeoMetadata({
    title: topicName,
    description,
    canonicalPath: topicRoute(slug),
    image: seoImage?.url
      ? {
          url: absoluteUrl(seoImage.url),
          width: seoImage.width || undefined,
          height: seoImage.height || undefined,
          alt: topicName,
        }
      : {
          url: buildDynamicOgImageUrl({
            eyebrow: "Topic",
            title: topicName,
            meta: posts?.totalDocs
              ? `${posts.totalDocs} ${posts.totalDocs === 1 ? "post" : "posts"}`
              : "Archive Topic",
          }),
          width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
          height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
          alt: topicName,
        },
    // An empty topic is a page with a heading and nothing else.
    ...(posts?.totalDocs ? {} : { robots: { index: false, follow: true } }),
  });
}

export default function Page(props: PageProps) {
  return (
    <PublicPageBoundary skeleton="listing">
      <PageContent {...props} />
    </PublicPageBoundary>
  );
}
