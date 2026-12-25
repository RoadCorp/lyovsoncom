import {
  CardByline,
  CardInitialPlate,
  ClampWords,
  GridCardCaptioned,
} from "@/components/grid/card/caption";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { CARD_FULL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import { PostDrillInLink } from "@/components/post-transitions/post-drill-in-link";
import { PostTransitionBoundary } from "@/components/post-transitions/post-transition-boundary";
import { formatShortDate } from "@/utilities/date";
import { dedupeRelationItemsById } from "@/utilities/dedupe-relation-items-by-id";
import { getLyovsonFirstName } from "@/utilities/lyovson-person";
import {
  getLabelTopic,
  getPostLabel,
  getPostTopics,
} from "@/utilities/post-label";
import type { PostSummary } from "@/utilities/post-summary";
import { lyovsonRoute, postRoute, topicRoute } from "@/utilities/routes";

export interface GridCardPostProps {
  className?: string;
  loading?: "lazy" | "eager";
  post: PostSummary;
  priority?: boolean;
}

// A byline line holds two topics beside the names; the post page has all.
const CARD_TOPICS = 2;

function PostCardByline({
  post,
  topics,
}: {
  post: Pick<PostSummary, "populatedAuthors">;
  topics: ReturnType<typeof getPostTopics>;
}) {
  const people = dedupeRelationItemsById(post.populatedAuthors).flatMap(
    (author) =>
      typeof author === "object" && author.username
        ? [
            {
              firstName: getLyovsonFirstName(author.name) || author.username,
              href: lyovsonRoute(author.username),
              id: author.id ?? author.username,
              name: author.name,
            },
          ]
        : []
  );
  const items = topics.slice(0, CARD_TOPICS).map((topic) => ({
    href: topicRoute(topic.slug),
    key: topic.id,
    label: topic.name,
  }));

  return <CardByline items={items} people={people} />;
}

export const GridCardPostFull = ({
  post,
  className,
  loading,
  priority,
}: GridCardPostProps) => {
  const { description, featuredImage, publishedAt, slug, title, type } = post;

  if (!slug) {
    return null;
  }

  const postHref = postRoute(slug);
  // The topic on the label line isn't repeated in the byline.
  const labelTopic = getLabelTopic(post);
  const topics = getPostTopics(post.topics).filter(
    ({ id }) => id !== labelTopic?.id
  );

  return (
    <PostTransitionBoundary variant="cardShell">
      <GridCardCaptioned
        byline={<PostCardByline post={post} topics={topics} />}
        className={className}
        dek={description}
        eyebrow={
          // Text, not a link: the title stays the card's first tab stop.
          <span className="card-eyebrow" data-post-type={type}>
            {getPostLabel(post)}
          </span>
        }
        media={
          featuredImage && typeof featuredImage === "object" ? (
            // Pointer shortcut only: the title link is the card's one tab stop.
            <PostDrillInLink
              aria-hidden="true"
              className="group block h-full overflow-hidden rounded-lg"
              href={postHref}
              tabIndex={-1}
            >
              <PostTransitionBoundary slug={slug} variant="media">
                <Media
                  className="media-frame flex h-full items-center justify-center"
                  frame={MEDIA_FRAMES.caption}
                  resource={featuredImage}
                  size={CARD_FULL_IMAGE_SIZE}
                  {...(loading ? { loading } : {})}
                  {...(priority ? { priority } : {})}
                />
              </PostTransitionBoundary>
            </PostDrillInLink>
          ) : (
            <CardInitialPlate title={title} />
          )
        }
        title={
          <PostDrillInLink className="card-caption-title group" href={postHref}>
            <PostTransitionBoundary slug={slug} variant="title">
              <h2 className="card-title ui-drawn-title tone-heading text-lg">
                <ClampWords text={title} />
              </h2>
            </PostTransitionBoundary>
          </PostDrillInLink>
        }
        when={
          publishedAt ? (
            <time dateTime={publishedAt}>{formatShortDate(publishedAt)}</time>
          ) : null
        }
      />
    </PostTransitionBoundary>
  );
};
