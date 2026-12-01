import type { Metadata } from "next";
import { AppLink } from "@/components/app-link";
import { GridCard, GridCardSection } from "@/components/grid";
import { JsonLd } from "@/components/json-ld";
import { Lozenge } from "@/components/ornaments";
import { TopicTag } from "@/components/topic-tag";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "@/utilities/generate-json-ld";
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

  return (
    <>
      <JsonLd data={collectionPageSchema} />
      <JsonLd data={breadcrumbSchema} />
      <GridCard interactive={false} slot="wideTop" variant="content">
        <GridCardSection className="flex flex-col gap-5">
          <div className="space-y-2">
            <h1 className="tone-heading text-2xl">Topics</h1>
            <p className="tone-muted text-sm leading-relaxed">{DESCRIPTION}</p>
          </div>
          <Lozenge className="ornament-gilt mx-auto block" size={6} />
          <ul className="flex flex-wrap gap-2">
            {topics.map((topic) => (
              <li key={topic.id}>
                <AppLink
                  aria-label={`${topic.name}: ${topic.postCount} ${topic.postCount === 1 ? "post" : "posts"}`}
                  className="rubric-tag-link block"
                  href={topicRoute(topic.slug)}
                  prefetch={false}
                >
                  <TopicTag className="px-3" color={topic.color}>
                    <span>{topic.name}</span>
                    <span
                      aria-hidden="true"
                      className="tone-muted tabular-nums"
                    >
                      {topic.postCount}
                    </span>
                  </TopicTag>
                </AppLink>
              </li>
            ))}
          </ul>
        </GridCardSection>
      </GridCard>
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
