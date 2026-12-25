import type { Metadata } from "next";
import { GridCardArchiveTitle } from "@/components/grid";
import {
  GridCardTopicIndex,
  topicIndexCardCount,
} from "@/components/grid/card/topic-index";
import { JsonLd } from "@/components/json-ld";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "@/utilities/generate-json-ld";
import type { TopicIndexEntry } from "@/utilities/get-topic";
import { getTopicIndex } from "@/utilities/get-topic";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import {
  absoluteUrl,
  homeRoute,
  topicRoute,
  topicsRoute,
} from "@/utilities/routes";
import {
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

export const prefetch = "partial";

const DESCRIPTION =
  "Every topic Rafa and Jess Lyóvson write about, with the number of posts in each.";

async function TopicsContent() {
  const topics = await getTopicIndex();

  const collectionPageSchema = generateCollectionPageSchema({
    name: "Topics",
    description: DESCRIPTION,
    url: absoluteUrl(topicsRoute()),
    itemCount: topics.length,
    items: topics.map((topic) => ({
      url: absoluteUrl(topicRoute(topic.slug)),
    })),
  });
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl(homeRoute()) },
    { name: "Topics", url: absoluteUrl(topicsRoute()) },
  ]);

  // Cards that hold four each at most, the topics shared evenly among them
  // (10 as 3, 2, 3, 2), and as many as make whole rows: with the nav and
  // the title plate, rows of two and of three (the page keeps three
  // columns on wider grids), so no row ends on a lone card.
  const cardCount = topicIndexCardCount(topics.length);
  const cards: TopicIndexEntry[][] = Array.from(
    { length: cardCount },
    (_, index) =>
      topics.slice(
        Math.round((index * topics.length) / cardCount),
        Math.round(((index + 1) * topics.length) / cardCount)
      )
  );

  return (
    <>
      <JsonLd data={collectionPageSchema} />
      <JsonLd data={breadcrumbSchema} />
      <GridCardArchiveTitle
        crest={true}
        description="Every subject we write about, with the number of posts in each."
        eyebrow="Index"
        slot="wideTop"
        status={`${topics.length} ${topics.length === 1 ? "topic" : "topics"}`}
        title="Topics"
      />
      {cards.map((card) => (
        <GridCardTopicIndex key={card[0]?.id} topics={card} />
      ))}
    </>
  );
}

export default function TopicsPage() {
  return (
    <PublicPageBoundary skeleton="index">
      <TopicsContent />
    </PublicPageBoundary>
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "Topics",
    description: DESCRIPTION,
    canonicalPath: topicsRoute(),
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow: "Index",
        title: "Topics",
        meta: "Subjects across essays, notes, and reviews",
      }),
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      alt: "Topics",
    },
  }),
};
