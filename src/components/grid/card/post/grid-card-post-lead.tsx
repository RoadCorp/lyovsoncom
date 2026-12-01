import {
  PostHeroFooter,
  postEyebrowItems,
} from "@/components/grid/card/hero/post-hero";
import { GridCardLead, leadTitleProps } from "@/components/grid/card/lead";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { CARD_FULL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import { PostDrillInLink } from "@/components/post-transitions/post-drill-in-link";
import { PostTransitionBoundary } from "@/components/post-transitions/post-transition-boundary";
import type { PostSummary } from "@/utilities/post-summary";
import { postRoute } from "@/utilities/routes";

/**
 * A listing's newest post as its lead spread: the featured image beside the
 * type and date, the whole title, the standfirst, and the byline and topics,
 * as the post's own hero sets them. A post without an image is set as type
 * across the spread.
 */
export function GridCardPostLead({
  post,
  priority,
}: {
  post: PostSummary;
  priority?: boolean;
}) {
  const { description, featuredImage, slug, title } = post;
  if (!slug) {
    return null;
  }

  const postHref = postRoute(slug);
  const titleProps = leadTitleProps(title);

  return (
    <PostTransitionBoundary variant="cardShell">
      <GridCardLead
        dek={description}
        eyebrow={postEyebrowItems(post)}
        footer={<PostHeroFooter post={post} />}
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
                  frame={MEDIA_FRAMES.lead}
                  resource={featuredImage}
                  size={CARD_FULL_IMAGE_SIZE}
                  {...(priority ? { priority } : {})}
                />
              </PostTransitionBoundary>
            </PostDrillInLink>
          ) : null
        }
        title={
          <PostDrillInLink className="group block" href={postHref}>
            <PostTransitionBoundary slug={slug} variant="title">
              <h2 className={titleProps.className} style={titleProps.style}>
                {title}
              </h2>
            </PostTransitionBoundary>
          </PostDrillInLink>
        }
      />
    </PostTransitionBoundary>
  );
}
