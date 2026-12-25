import type { Topic } from "@/payload-types";
import { dedupeRelationItemsById } from "@/utilities/dedupe-relation-items-by-id";
import type { PostSummary } from "@/utilities/post-summary";

type LabelledPost = Partial<Pick<PostSummary, "topics" | "type">>;

/** A post's topics that have a page to link to. */
export function getPostTopics(topics: PostSummary["topics"]) {
  return dedupeRelationItemsById(topics).filter(
    (topic): topic is Topic & { slug: string } =>
      typeof topic === "object" && Boolean(topic.slug)
  );
}

/**
 * The topic that labels a post. An article is what a post is unless it says
 * otherwise, so it goes by its first topic; a review or a video names itself.
 */
export function getLabelTopic({ topics, type }: LabelledPost) {
  return !type || type === "article" ? getPostTopics(topics).at(0) : undefined;
}

/** The word on a post's label line: its topic, or its type. */
export function getPostLabel(post: LabelledPost): string {
  return getLabelTopic(post)?.name ?? post.type ?? "article";
}
