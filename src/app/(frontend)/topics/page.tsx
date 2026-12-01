import type { Metadata } from "next";
import { GridCardArchiveTitle } from "@/components/grid";
import {
  GridCardTopicIndex,
  TOPIC_INDEX_ENTRIES_PER_CARD,
} from "@/components/grid/card/topic-index";
import { JsonLd } from "@/components/json-ld";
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

export default async function TopicsPage() {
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

  const cards: TopicIndexEntry[][] = [];
  for (
    let start = 0;
    start < topics.length;
    start += TOPIC_INDEX_ENTRIES_PER_CARD
  ) {
    cards.push(topics.slice(start, start + TOPIC_INDEX_ENTRIES_PER_CARD));
  }

  return (
    <>
      <JsonLd data={collectionPageSchema} />
      <JsonLd data={breadcrumbSchema} />
      <GridCardArchiveTitle
        crest={true}
        description="Every subject we write about, with the number of posts in each."
        eyebrow="Index"
        status={`${topics.length} ${topics.length === 1 ? "topic" : "topics"}`}
        title="Topics"
      />
      {cards.map((card) => (
        <GridCardTopicIndex key={card[0]?.id} topics={card} />
      ))}
    </>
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
