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
import type { Topic } from "@/payload-types";
import { formatShortDate } from "@/utilities/date";
import { dedupeRelationItemsById } from "@/utilities/dedupe-relation-items-by-id";
import { getLyovsonFirstName } from "@/utilities/lyovson-person";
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
}: {
  post: Pick<PostSummary, "populatedAuthors" | "topics">;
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
  const items = dedupeRelationItemsById(post.topics)
    .filter(
      (topic): topic is Topic & { slug: string } =>
        typeof topic === "object" && Boolean(topic.slug)
    )
    .slice(0, CARD_TOPICS)
    .map((topic) => ({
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
  const postType = type || "article";

  return (
    <PostTransitionBoundary variant="cardShell">
      <GridCardCaptioned
        byline={<PostCardByline post={post} />}
        className={className}
        dek={description}
        eyebrow={
          <span className="card-eyebrow" data-post-type={postType}>
            {postType}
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
