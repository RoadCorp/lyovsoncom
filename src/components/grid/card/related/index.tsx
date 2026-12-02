import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_CARD_ROWS } from "@/components/grid/layout";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { CARD_THUMBNAIL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import { Lozenge } from "@/components/ornaments";
import { PostDrillInLink } from "@/components/post-transitions/post-drill-in-link";
import { PostTransitionBoundary } from "@/components/post-transitions/post-transition-boundary";
import { cn } from "@/lib/utils";
import { formatShortDate } from "@/utilities/date";
import type { PostSummary } from "@/utilities/post-summary";
import { postRoute } from "@/utilities/routes";

function isUniquePostWithSlug(
  post: number | PostSummary,
  seenSlugs: Set<string>
): post is PostSummary & { slug: string } {
  if (typeof post === "number" || !post.slug || seenSlugs.has(post.slug)) {
    return false;
  }

  seenSlugs.add(post.slug);
  return true;
}

export const GridCardRelatedPosts = ({
  posts,
  className,
}: {
  posts: (number | PostSummary)[];
  className?: string;
}) => {
  const seenSlugs = new Set<string>();
  const uniquePosts = posts.filter((post) =>
    isUniquePostWithSlug(post, seenSlugs)
  );

  return (
    <GridCard className={cn("print-hide", className)} frameLabel="Related">
      {uniquePosts.map((post, index) => {
        const rowClass = GRID_CARD_ROWS[index];
        const dateLabel = formatShortDate(post.publishedAt);
        return (
          <PostDrillInLink
            aria-label={`Read related post: ${post.title}`}
            className={cn(
              "group ui-interactive col-start-1 col-end-4",
              rowClass
            )}
            href={postRoute(post.slug)}
            key={post.id}
          >
            <PostTransitionBoundary variant="cardShell">
              <GridCardSection
                className={
                  "surface-row grid h-full grid-cols-3 grid-rows-1 gap-2"
                }
                flush={true}
              >
                {post.featuredImage ? (
                  <PostTransitionBoundary slug={post.slug} variant="media">
                    <Media
                      className="media-frame flex h-full items-center justify-center"
                      fit="fill"
                      frame={MEDIA_FRAMES.thumbnail}
                      resource={post.featuredImage}
                      size={CARD_THUMBNAIL_IMAGE_SIZE}
                    />
                  </PostTransitionBoundary>
                ) : null}
                <div className="col-start-2 col-end-4 row-start-1 row-end-2 flex flex-col justify-center gap-1 py-2 pe-3.5">
                  <p className="type-eyebrow flex items-center gap-1.5">
                    <span
                      className="card-eyebrow"
                      data-post-type={post.type || "article"}
                    >
                      {post.type || "article"}
                    </span>
                    {dateLabel ? (
                      <>
                        <Lozenge className="ornament-gilt" size={5} />
                        <span className="tone-muted">{dateLabel}</span>
                      </>
                    ) : null}
                  </p>
                  <PostTransitionBoundary slug={post.slug} variant="title">
                    <h2 className="ui-drawn-title tone-heading line-clamp-2 font-serif text-base leading-snug font-semibold">
                      {post.title}
                    </h2>
                  </PostTransitionBoundary>
                </div>
                <span aria-hidden="true" className="activity-spine" />
              </GridCardSection>
            </PostTransitionBoundary>
          </PostDrillInLink>
        );
      })}
    </GridCard>
  );
};
