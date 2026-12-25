import { ArrowLeft, FileText } from "lucide-react";
import { AppLink } from "@/components/app-link";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_HERO_PANELS } from "@/components/grid/layout";
import { IntentLink } from "@/components/intent-link";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { CARD_FULL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import { MediaFallback } from "@/components/Media/media-fallback";
import { PostTransitionBoundary } from "@/components/post-transitions/post-transition-boundary";
import { TopicTagList } from "@/components/topic-tag";
import { cn } from "@/lib/utils";
import type { Post, Topic } from "@/payload-types";
import { formatShortDate } from "@/utilities/date";
import { dedupeRelationItemsById } from "@/utilities/dedupe-relation-items-by-id";
import { getPublishedProject } from "@/utilities/public-project";
import {
  estimateReadingTimeMinutes,
  formatReadingTime,
} from "@/utilities/reading-time";
import {
  lyovsonRoute,
  postsRoute,
  projectRoute,
  transitionTypes,
} from "@/utilities/routes";
import { HeroEyebrow, HeroStage, heroTitleProps } from "./hero-stage";

function PostHeroDescription({ description }: { description: string }) {
  return (
    <PostTransitionBoundary variant="dek">
      <p className="standfirst">{description}</p>
    </PostTransitionBoundary>
  );
}

/**
 * Back to the archive this page belongs to. Unlike the browser's Back
 * button, a link navigation can carry a transition type, so the shared
 * image and title morph back into their card.
 */
function HeroBackLink({ href, label }: { href: string; label: string }) {
  return (
    <IntentLink
      aria-label={`Back to ${label.toLowerCase()}`}
      className="hero-back-link"
      href={href}
      transitionTypes={[transitionTypes.navBack]}
    >
      <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
      <span>{label}</span>
    </IntentLink>
  );
}

/**
 * Type (an article, the default, goes unnamed), date and, where the body is at hand, reading time: the eyebrow over
 * a post's title, on its hero and on a listing's lead.
 */
export function postEyebrowItems(
  post: Pick<Post, "publishedAt" | "type"> & Partial<Pick<Post, "content">>
) {
  const postType = post.type || "article";
  const readingMinutes = post.content
    ? estimateReadingTimeMinutes(post.content)
    : null;
  return [
    postType === "article" ? null : (
      <span className="card-eyebrow" data-post-type={postType} key="type">
        {postType}
      </span>
    ),
    post.publishedAt ? (
      <time className="tone-muted" dateTime={post.publishedAt} key="date">
        {formatShortDate(post.publishedAt)}
      </time>
    ) : null,
    readingMinutes ? (
      <span className="tone-muted" key="reading">
        {formatReadingTime(readingMinutes)}
      </span>
    ) : null,
  ].filter(Boolean);
}

/** Byline and topics at the foot of a hero's or a lead's title panel. */
export function PostHeroFooter({
  post,
}: {
  post: Pick<Post, "populatedAuthors" | "project" | "topics">;
}) {
  const authors = dedupeRelationItemsById(post.populatedAuthors).filter(
    (author) => typeof author === "object" && author.username
  );
  const topics = dedupeRelationItemsById(post.topics).filter(
    (topic): topic is Topic => typeof topic === "object" && Boolean(topic.slug)
  );
  const project = getPublishedProject(post.project);

  return (
    <footer className="hero-footer flex flex-col gap-3 pt-4">
      <p className="tone-muted flex flex-wrap items-baseline gap-x-1.5 text-sm">
        {authors.length > 0 ? <span>By</span> : null}
        {authors.map((author, index) => (
          <span key={author.id}>
            <AppLink
              className="content-link font-medium"
              href={lyovsonRoute(author.username as string)}
              prefetch={false}
            >
              {author.name}
            </AppLink>
            {index < authors.length - 1 ? " and" : ""}
          </span>
        ))}
        {project ? (
          <>
            <span>in</span>
            <AppLink
              className="content-link font-medium"
              href={projectRoute(project.slug)}
              prefetch={false}
            >
              {project.name}
            </AppLink>
          </>
        ) : null}
      </p>
      {topics.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          <TopicTagList itemLabel="posts" max={4} topics={topics} />
        </div>
      ) : null}
    </footer>
  );
}

export const GridCardHero = ({
  className,
  post,
}: {
  className?: string;
  post: Post;
}) => {
  if (!post.slug) {
    return null;
  }

  return (
    <PostTransitionBoundary variant="heroShell">
      <GridCard className={className} crest={true} slot="hero">
        {post.featuredImage && typeof post.featuredImage !== "string" ? (
          <GridCardSection className={GRID_HERO_PANELS.media} flush={true}>
            <PostTransitionBoundary slug={post.slug} variant="media">
              <Media
                className="media-frame flex h-full items-center justify-center"
                frame={MEDIA_FRAMES.hero}
                priority={true}
                resource={post.featuredImage}
                size={CARD_FULL_IMAGE_SIZE}
              />
            </PostTransitionBoundary>
          </GridCardSection>
        ) : (
          <GridCardSection className={GRID_HERO_PANELS.media} flush={true}>
            <MediaFallback icon={FileText} label={post.type || "article"} />
          </GridCardSection>
        )}

        <HeroStage>
          <div className="flex h-full flex-col gap-4">
            <div className="flex flex-col items-start gap-1.5">
              <HeroBackLink href={postsRoute()} label="Posts" />
              <HeroEyebrow>{postEyebrowItems(post)}</HeroEyebrow>
            </div>
            <div className="flex flex-1 flex-col justify-center gap-3">
              <PostTransitionBoundary slug={post.slug} variant="title">
                <h1
                  className={cn(
                    "tone-heading text-balance",
                    heroTitleProps(post.title).className
                  )}
                  style={heroTitleProps(post.title).style}
                >
                  {post.title}
                </h1>
              </PostTransitionBoundary>
              {post.description ? (
                <PostHeroDescription description={post.description} />
              ) : null}
            </div>
            <PostHeroFooter post={post} />
          </div>
        </HeroStage>
      </GridCard>
    </PostTransitionBoundary>
  );
};
