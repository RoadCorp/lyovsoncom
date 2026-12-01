import { BriefcaseBusiness, Calendar, FileText, PenTool } from "lucide-react";
import { AppLink } from "@/components/app-link";
import { CardDate } from "@/components/card-date";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { Media } from "@/components/Media";
import { CARD_COVER_IMAGE_SIZE } from "@/components/Media/image-sizes";
import { MediaFallback } from "@/components/Media/media-fallback";
import { PostDrillInLink } from "@/components/post-transitions/post-drill-in-link";
import { PostTransitionBoundary } from "@/components/post-transitions/post-transition-boundary";
import { TopicPillList } from "@/components/topic-pill";
import { cn } from "@/lib/utils";
import { dedupeRelationItemsById } from "@/utilities/dedupe-relation-items-by-id";
import type { PostSummary } from "@/utilities/post-summary";
import { getPublishedProject } from "@/utilities/public-project";
import { lyovsonRoute, postRoute, projectRoute } from "@/utilities/routes";

export interface GridCardPostProps {
  className?: string;
  /** The page's lead item wears the crest frame. */
  crest?: boolean;
  loading?: "lazy" | "eager";
  post: PostSummary;
  priority?: boolean;
}

interface ProjectLinkData {
  href:
    | ReturnType<typeof projectRoute>
    | ReturnType<typeof postRoute> extends infer _T
    ? string
    : never;
  key: number | string;
  label: string;
}

function getProjectLinkData(
  project: PostSummary["project"]
): ProjectLinkData | null {
  const published = getPublishedProject(project);
  if (!published) {
    return null;
  }

  const projectName = published.name?.trim() || "Project";

  return {
    href: projectRoute(published.slug),
    key: published.id ?? projectName,
    label: projectName,
  };
}

export const GridCardPostFull = ({
  post,
  className,
  crest,
  loading,
  priority,
}: GridCardPostProps) => {
  const {
    topics,
    project,
    populatedAuthors,
    featuredImage,
    publishedAt,
    title,
    slug,
    type,
  } = post;

  if (!slug) {
    return null;
  }

  const postHref = postRoute(slug);
  const postType = type || "article";
  const projectLink = getProjectLinkData(project);
  const topicItems = dedupeRelationItemsById(topics)
    .filter((topic) => typeof topic === "object")
    .filter((topic) => Boolean(topic.slug));
  // One topic (or none) doesn't fill a well of its own: it joins the byline
  // and date in one rail panel the height of both cells.
  const mergedRail = topicItems.length < 2;
  const topicPills = (
    <TopicPillList
      allTopicsHref={postHref}
      itemLabel="posts"
      topics={topicItems}
    />
  );

  return (
    <PostTransitionBoundary variant="cardShell">
      <GridCard as="article" className={className} crest={crest}>
        {featuredImage && typeof featuredImage !== "string" ? (
          <GridCardSection
            className="col-start-1 col-end-3 row-start-1 row-end-3"
            flush={true}
          >
            {/* Pointer shortcut only: the title link is the card's one tab stop. */}
            <PostDrillInLink
              aria-hidden="true"
              className="group block h-full overflow-hidden rounded-lg"
              href={postHref}
              tabIndex={-1}
            >
              <PostTransitionBoundary slug={slug} variant="media">
                <Media
                  className="media-frame flex h-full items-center justify-center"
                  imgClassName="h-full object-cover"
                  pictureClassName="h-full"
                  resource={featuredImage}
                  size={CARD_COVER_IMAGE_SIZE}
                  {...(loading ? { loading } : {})}
                  {...(priority ? { priority } : {})}
                />
              </PostTransitionBoundary>
            </PostDrillInLink>
          </GridCardSection>
        ) : (
          <GridCardSection
            className="col-start-1 col-end-3 row-start-1 row-end-3"
            flush={true}
          >
            <MediaFallback icon={FileText} />
          </GridCardSection>
        )}

        <GridCardSection className="surface-title-stage col-start-1 col-end-4 row-start-3 row-end-4 flex h-full flex-col justify-center pt-5">
          <PostDrillInLink
            className="group flex h-full flex-col items-center justify-center gap-1.5"
            href={postHref}
          >
            <span
              className="card-eyebrow type-eyebrow"
              data-post-type={postType}
            >
              {postType}
            </span>
            <PostTransitionBoundary slug={slug} variant="title">
              <h2 className="card-title ui-drawn-title tone-heading text-center text-lg">
                {title}
              </h2>
            </PostTransitionBoundary>
          </PostDrillInLink>
        </GridCardSection>

        {mergedRail ? null : (
          <GridCardSection className="surface-rail-panel card-rail-stack card-topic-stack col-start-3 col-end-4 row-start-1 row-end-2">
            {topicPills}
          </GridCardSection>
        )}

        <GridCardSection
          className={cn(
            "surface-rail-panel card-rail-stack card-meta-stack col-start-3 col-end-4 row-end-3",
            mergedRail ? "row-start-1" : "row-start-2"
          )}
        >
          {mergedRail && topicItems.length > 0 ? (
            <div className="card-topic-stack mb-1 flex flex-col">
              {topicPills}
            </div>
          ) : null}
          {dedupeRelationItemsById(populatedAuthors).map((author) => {
            if (!(typeof author === "object" && author.username)) {
              return null;
            }

            return (
              <AppLink
                aria-label={`View ${author.name}'s profile`}
                className="ui-meta-link"
                href={lyovsonRoute(author.username)}
                key={author.id}
                prefetch={false}
              >
                <PenTool aria-hidden="true" className="h-5 w-5" />
                <span className="text-xs font-medium">
                  {author.name?.split(" ").at(0)}
                </span>
              </AppLink>
            );
          })}

          <div className="tone-muted flex items-center gap-2 text-xs">
            <Calendar aria-hidden="true" className="h-5 w-5" />
            <CardDate dateTime={publishedAt} value={publishedAt} />
          </div>

          {projectLink ? (
            <AppLink
              aria-label={`View ${projectLink.label} project`}
              className="ui-meta-link"
              href={projectLink.href}
              prefetch={false}
            >
              <BriefcaseBusiness aria-hidden="true" className="h-5 w-5" />
              <span className="line-clamp-2 text-xs font-medium">
                {projectLink.label}
              </span>
            </AppLink>
          ) : null}
        </GridCardSection>
      </GridCard>
    </PostTransitionBoundary>
  );
};
