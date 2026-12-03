import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  GRID_SLOTS,
  GridCard,
  GridCardHero,
  GridCardReferences,
  GridCardRelatedPosts,
  GridCardSection,
  GridCardTableOfContents,
  getPostRailItemClass,
  TableOfContentsDisclosure,
} from "@/components/grid";
import { MAX_VISIBLE_REFERENCES } from "@/components/grid/card/references/grid-card-references";
import { JsonLd } from "@/components/json-ld";
import { OptionalErrorBoundary } from "@/components/optional-error-boundary";
import { Finis } from "@/components/ornaments";
import { PostColophonActions } from "@/components/post-colophon-actions";
import { PostTransitionBoundary } from "@/components/post-transitions/post-transition-boundary";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import RichText from "@/components/RichText";
import { ReadingProgress } from "@/components/reading-progress";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Lyovson, Media, Post, Reference } from "@/payload-types";
import { publishedPostsWhere } from "@/utilities/content-queries";
import { formatShortDate } from "@/utilities/date";
import { ensureStaticParams } from "@/utilities/ensure-static-params";
import { extractLexicalHeadings } from "@/utilities/extract-lexical-headings";
import {
  extractLexicalText,
  getFirstParagraphLength,
} from "@/utilities/extract-lexical-text";
import {
  generateArticleSchema,
  generateBreadcrumbSchema,
} from "@/utilities/generate-json-ld";
import { getPost } from "@/utilities/get-post";
import { getRelatedPosts } from "@/utilities/get-related-content";
import {
  getLyovsonPersonInput,
  getLyovsonSameAs,
} from "@/utilities/lyovson-person";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import { getPayloadClient } from "@/utilities/payload-client";
import { getPublishedProject } from "@/utilities/public-project";
import { absoluteUrl, postRoute, postsRoute } from "@/utilities/routes";
import {
  buildNotFoundMetadata,
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

export const prefetch = "partial";

const WHITESPACE_SPLIT = /\s+/u;

interface Args {
  params: Promise<{
    slug: string;
  }>;
}

type PostWithLegacyMeta = Post & {
  meta?: { description?: string; image?: unknown };
  seo?: {
    title?: string | null;
    description?: string | null;
    image?: Media | number | null;
  };
};

function getPostKeywords(post: Post) {
  const keywords =
    post.topics
      ?.map((topic) => {
        if (typeof topic === "object" && topic !== null) {
          return topic.name || topic.slug || "";
        }

        return "";
      })
      .filter(Boolean) || [];

  return [...new Set(keywords)];
}

function getPostMetaImage(post: PostWithLegacyMeta) {
  const postImage = post.seo?.image || post.featuredImage || post.meta?.image;
  return postImage && typeof postImage === "object"
    ? (postImage as Media)
    : null;
}

function getPostSectionSlug(post: Post) {
  return getPublishedProject(post.project)?.slug ?? null;
}

const X_PROFILE_PATTERN =
  /^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/(?<handle>\w+)\/?$/iu;

/** The first author's X handle; their site username is not an X account. */
function getPostTwitterCreator(post: Post) {
  const author = post.authors?.[0];
  const sameAs =
    typeof author === "object" && author !== null
      ? getLyovsonSameAs(author as Lyovson)
      : undefined;
  const handle = sameAs
    ?.map((url) => url.match(X_PROFILE_PATTERN)?.groups?.handle)
    .find(Boolean);
  return handle ? `@${handle}` : undefined;
}

function getPostOtherMetadata(post: Post, keywords: string[] | undefined) {
  const projectSlug = getPostSectionSlug(post);
  const aiAuthors = post.populatedAuthors?.length
    ? post.populatedAuthors
        .map((author) => author.username || author.name)
        .join(",")
    : null;

  return {
    ...(process.env.FACEBOOK_APP_ID
      ? { "fb:app_id": process.env.FACEBOOK_APP_ID }
      : {}),
    ...(post.populatedAuthors?.length
      ? {
          "article:author": post.populatedAuthors
            .map((author) => author.name)
            .join(", "),
        }
      : {}),
    ...(post.publishedAt ? { "article:published_time": post.publishedAt } : {}),
    ...(post.updatedAt ? { "article:modified_time": post.updatedAt } : {}),
    ...(projectSlug ? { "article:section": projectSlug } : {}),
    ...(keywords?.length ? { "article:tag": keywords.join(", ") } : {}),
    "ai-content-type": "article",
    "ai-content-license": "attribution-required",
    "ai-content-language": "en",
    ...(projectSlug ? { "ai-project": projectSlug } : {}),
    ...(keywords?.length ? { "ai-topics": keywords.join(",") } : {}),
    ...(aiAuthors ? { "ai-authors": aiAuthors } : {}),
  };
}

function collectPostReferences(post: Post) {
  const reviewedIds = new Set<number>();
  const refs: Reference[] = [];
  const seenIds = new Set<number>();

  for (const ref of post.reference ?? []) {
    if (typeof ref === "object" && ref !== null && !seenIds.has(ref.id)) {
      seenIds.add(ref.id);
      reviewedIds.add(ref.id);
      refs.push(ref);
    }
  }
  for (const ref of post.references ?? []) {
    if (typeof ref === "object" && ref !== null && !seenIds.has(ref.id)) {
      seenIds.add(ref.id);
      refs.push(ref);
    }
  }

  const chunks: Reference[][] = [];
  for (let start = 0; start < refs.length; start += MAX_VISIBLE_REFERENCES) {
    chunks.push(refs.slice(start, start + MAX_VISIBLE_REFERENCES));
  }

  const isReviewWithSubject = post.type === "review" && reviewedIds.size > 0;
  return {
    chunks,
    hasReferences: refs.length > 0,
    notes: isReviewWithSubject
      ? Object.fromEntries([...reviewedIds].map((id) => [id, "Reviewed"]))
      : undefined,
    primaryLabel: isReviewWithSubject ? "Reviewed & Referenced" : "References",
  };
}

function PostPrimaryReferences({
  chunks,
  hasContents,
  notes,
  primaryLabel,
}: {
  chunks: Reference[][];
  hasContents: boolean;
  notes?: Record<number, string | undefined>;
  primaryLabel: string;
}) {
  if (hasContents) {
    return (
      <GridCardReferences
        label={primaryLabel}
        notes={notes}
        references={chunks[0] ?? []}
      />
    );
  }

  return (
    <div className="flex flex-col gap-(--grid-row-gap)">
      {chunks.map((chunk, index) => (
        <GridCardReferences
          key={chunk[0]?.id ?? index}
          label={index === 0 ? primaryLabel : "More References"}
          notes={notes}
          references={chunk}
        />
      ))}
    </div>
  );
}

function PostOverflowReferences({
  chunks,
  notes,
}: {
  chunks: Reference[][];
  notes?: Record<number, string | undefined>;
}) {
  if (chunks.length === 0) {
    return null;
  }

  return (
    <PostTransitionBoundary variant="rail">
      <div className="g2:col-start-1 g2:col-end-3 g2:grid-cols-2 g3:col-start-2 g3:col-end-4 grid w-full grid-cols-1 gap-x-(--grid-gap) gap-y-(--grid-row-gap)">
        {chunks.map((chunk, index) => (
          <GridCardReferences
            key={chunk[0]?.id ?? index}
            label="More References"
            notes={notes}
            references={chunk}
          />
        ))}
      </div>
    </PostTransitionBoundary>
  );
}

async function PostPageContent({ params: paramsPromise }: Args) {
  const { slug } = await paramsPromise;

  const post = await getPost(slug);
  if (!post?.content) {
    return notFound();
  }

  const postImage =
    post.featuredImage && typeof post.featuredImage === "object"
      ? (post.featuredImage as Media)
      : null;
  const imageUrl = postImage?.url ? absoluteUrl(postImage.url) : undefined;
  const keywords = getPostKeywords(post);
  const {
    chunks: referenceChunks,
    hasReferences,
    notes: referenceNotes,
    primaryLabel: primaryRefsLabel,
  } = collectPostReferences(post);
  const headings = extractLexicalHeadings(post.content);
  const hasContents = headings.length >= 3;
  const isArticle = (post.type || "article") === "article";
  const useWoodcutInitial =
    isArticle && getFirstParagraphLength(post.content) >= 120;
  const canonicalUrl = absoluteUrl(postRoute(slug));
  const railFlags = { hasContents, hasReferences };
  const plainText = extractLexicalText(post.content).trim();
  const wordCount = plainText
    ? plainText.split(WHITESPACE_SPLIT).length
    : undefined;
  const articleSection = keywords?.[0];

  const articleSchema = generateArticleSchema({
    title: post.seo?.title || post.title,
    description: post.seo?.description || post.description || undefined,
    slug,
    publishedAt: post.publishedAt || undefined,
    updatedAt: post.updatedAt || undefined,
    imageUrl,
    imageWidth: postImage?.width || undefined,
    imageHeight: postImage?.height || undefined,
    authors:
      post.authors
        ?.map((author) =>
          typeof author === "object" && author !== null
            ? getLyovsonPersonInput(author as Lyovson)
            : null
        )
        .filter((author) => author !== null) || undefined,
    articleSection,
    keywords,
    wordCount,
  });

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl("/") },
    { name: "Posts", url: absoluteUrl(postsRoute()) },
    { name: post.title },
  ]);

  return (
    <>
      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />
      <ReadingProgress />

      <GridCardHero post={post} />

      {/* Desktop Contents sits in the left rail from g2+, so placing it before
          the body aligns Tab order with visual order on the first screen. */}
      {hasContents ? (
        <PostTransitionBoundary variant="rail">
          <div className={getPostRailItemClass("contents", railFlags)}>
            <GridCardTableOfContents headings={headings} />
          </div>
        </PostTransitionBoundary>
      ) : null}

      <PostTransitionBoundary variant="body">
        <GridCard
          id="post-article-body"
          interactive={false}
          slot="bodyBelowHero"
          variant="content"
        >
          <GridCardSection className="[container-type:inline-size]">
            {hasContents ? (
              <TableOfContentsDisclosure headings={headings} />
            ) : null}
            <RichText
              className={cn(useWoodcutInitial && "content-prose--article")}
              content={post.content}
              enableGutter={false}
              enableProse={true}
            />
            <Finis />
            <p className="post-print-source hidden print:block">
              Source: {canonicalUrl}
            </p>
            <PostColophonActions title={post.title} url={canonicalUrl} />
          </GridCardSection>
        </GridCard>
      </PostTransitionBoundary>

      {/* With two columns the body spans both, so the rail splits: the first
          rail card fills the slot under the menu and the rest follow the body. */}
      <aside
        className={GRID_SLOTS.postRail}
        data-has-contents={hasContents ? "" : undefined}
      >
        {hasReferences ? (
          <PostTransitionBoundary variant="rail">
            <div className={getPostRailItemClass("references", railFlags)}>
              <PostPrimaryReferences
                chunks={referenceChunks}
                hasContents={hasContents}
                notes={referenceNotes}
                primaryLabel={primaryRefsLabel}
              />
            </div>
          </PostTransitionBoundary>
        ) : null}

        <PostTransitionBoundary variant="rail">
          <div className={getPostRailItemClass("related", railFlags)}>
            <OptionalErrorBoundary title="Unable to load recommended posts.">
              <Suspense
                fallback={
                  <div className="surface-panel surface-loading h-(--grid-card-1x1) w-(--grid-card-1x1) animate-pulse rounded-xl">
                    <Skeleton className="surface-chip h-full w-full" />
                  </div>
                }
              >
                <RecommendedPosts
                  currentPostId={post.id}
                  currentSlug={post.slug}
                  recommendedIds={
                    post.recommended_post_ids as number[] | undefined
                  }
                />
              </Suspense>
            </OptionalErrorBoundary>
          </div>
        </PostTransitionBoundary>

        {hasContents ? (
          <PostOverflowReferences
            chunks={referenceChunks.slice(1)}
            notes={referenceNotes}
          />
        ) : null}
      </aside>
    </>
  );
}

async function RecommendedPosts({
  currentPostId,
  currentSlug,
  recommendedIds,
}: {
  currentPostId: number;
  currentSlug?: string | null;
  recommendedIds?: number[];
}) {
  if (!(recommendedIds && recommendedIds.length > 0)) {
    return null;
  }

  const posts = await getRelatedPosts(recommendedIds);

  const seenSlugs = new Set<string>();
  const docs = posts.filter((post) => {
    if (post.id === currentPostId) {
      return false;
    }
    if (currentSlug && post.slug === currentSlug) {
      return false;
    }
    if (!post.slug) {
      return true;
    }
    if (seenSlugs.has(post.slug)) {
      return false;
    }
    seenSlugs.add(post.slug);
    return true;
  });
  if (docs.length === 0) {
    return null;
  }

  return <GridCardRelatedPosts posts={docs} />;
}

export async function generateStaticParams() {
  "use cache";
  cacheTag("posts");
  cacheLife("static");

  const payload = await getPayloadClient();
  const posts = await payload.find({
    collection: "posts",
    depth: 0,
    limit: 1000,
    pagination: false,
    select: {
      slug: true,
    },
    where: publishedPostsWhere(),
  });

  return ensureStaticParams(
    posts.docs
      .filter((post) => post.slug)
      .map((post) => ({
        slug: post.slug,
      })),
    { slug: "__placeholder__" }
  );
}

export async function generateMetadata({
  params: paramsPromise,
}: Args): Promise<Metadata> {
  const { slug } = await paramsPromise;

  const post = await getPost(slug);
  if (!post) {
    return buildNotFoundMetadata({
      description: "The requested post could not be found",
    });
  }

  const postWithLegacyMeta = post as PostWithLegacyMeta;
  const title = postWithLegacyMeta.seo?.title || post.title;
  const description =
    postWithLegacyMeta.seo?.description ||
    post.description ||
    postWithLegacyMeta.meta?.description ||
    "";
  const metaImage = getPostMetaImage(postWithLegacyMeta);
  const imageUrl = metaImage?.url || null;
  const ogImageAlt = metaImage?.alt || title;
  const keywords = getPostKeywords(post);
  const canonicalRoute = postRoute(slug);
  const authorNames =
    post.populatedAuthors
      ?.map((author) => author.name)
      .filter((name): name is string => Boolean(name))
      .join(" & ") || "Rafa & Jess Lyóvson";
  const publishedLabel = formatShortDate(post.publishedAt);
  const dynamicOgUrl = buildDynamicOgImageUrl({
    eyebrow: post.type || "article",
    title,
    meta: publishedLabel ? `${authorNames} · ${publishedLabel}` : authorNames,
  });

  return buildSeoMetadata({
    title,
    description,
    canonicalPath: canonicalRoute,
    keywords,
    openGraphType: "article",
    publishedTime: post.publishedAt || undefined,
    modifiedTime: post.updatedAt || undefined,
    authors:
      post.populatedAuthors
        ?.map((author) => author.username)
        .filter((username): username is string => Boolean(username))
        .map((username) => absoluteUrl(`/${username}`)) || [],
    creator: getPostTwitterCreator(post),
    image: imageUrl
      ? {
          url: imageUrl,
          width: metaImage?.width || DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
          height: metaImage?.height || DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
          alt: ogImageAlt,
        }
      : {
          url: dynamicOgUrl,
          width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
          height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
          alt: title,
        },
    other: getPostOtherMetadata(post, keywords),
  });
}

export default function PostPage(props: Args) {
  return (
    <PublicPageBoundary skeleton="post">
      <PostPageContent {...props} />
    </PublicPageBoundary>
  );
}
