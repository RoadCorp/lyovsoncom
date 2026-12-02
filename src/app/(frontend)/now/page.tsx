import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { ActivitiesArchive } from "@/components/ActivitiesArchive";
import {
  GRID_CARD_ROWS,
  GridCard,
  GridCardActivityLedger,
  GridCardSection,
} from "@/components/grid";
import { IntentLink } from "@/components/intent-link";
import { JsonLd } from "@/components/json-ld";
import { Lozenge } from "@/components/ornaments";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import { cn } from "@/lib/utils";
import { formatShortDate } from "@/utilities/date";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "@/utilities/generate-json-ld";
import {
  getActivityCount,
  getActivityTypeCounts,
  getLatestActivities,
  getOngoingActivities,
} from "@/utilities/get-activity";
import { getLatestPosts, getPostCount } from "@/utilities/get-post";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import {
  absoluteUrl,
  activitiesRoute,
  activityUrl,
  homeRoute,
  nowRoute,
  postRoute,
  postsRoute,
  postUrl,
  transitionTypes,
} from "@/utilities/routes";
import {
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

export const prefetch = "partial";

// With Ledger + Recent Writing (2 utility cards), 7 activities make 9 cards
// (3 full rows of 3 at g3, zero orphan). If more than 7 are in progress,
// show all of them and top up to the next multiple of 3.
const BASE_NOW_ACTIVITY_COUNT = 7;
const RECENT_POST_COUNT = 3;

function targetNowActivityCount(ongoingCount: number): number {
  const minCount = Math.max(BASE_NOW_ACTIVITY_COUNT, ongoingCount);
  const remainder = (2 + minCount) % 3;
  return remainder === 0 ? minCount : minCount + (3 - remainder);
}

async function NowPageContent() {
  const [
    ongoingActivities,
    latestActivities,
    activityCount,
    counts,
    latestPosts,
    postCount,
  ] = await Promise.all([
    getOngoingActivities(),
    getLatestActivities(BASE_NOW_ACTIVITY_COUNT + 6),
    getActivityCount(),
    getActivityTypeCounts(),
    getLatestPosts(RECENT_POST_COUNT),
    getPostCount(),
  ]);

  const ongoingIds = new Set(ongoingActivities.map((activity) => activity.id));
  const targetCount = targetNowActivityCount(ongoingActivities.length);
  const recentFinished = latestActivities.docs.filter(
    (activity) => !ongoingIds.has(activity.id)
  );
  const displayedActivities = [
    ...ongoingActivities,
    ...recentFinished.slice(
      0,
      Math.max(0, targetCount - ongoingActivities.length)
    ),
  ];

  const totalActivities = activityCount.totalDocs;

  const schemaItems = [
    ...latestPosts.docs
      .filter((post) => post.slug)
      .map((post) => ({ url: postUrl(post.slug as string) })),
    ...displayedActivities
      .map((activity) => {
        const url = activityUrl(activity);
        return url ? { url } : null;
      })
      .filter((item): item is { url: string } => item !== null),
  ];

  const collectionPageSchema = generateCollectionPageSchema({
    name: "Now & Lately",
    description:
      "A living ledger of what Rafa and Jess Lyóvson have been reading, watching, listening to, playing, and writing lately.",
    url: absoluteUrl(nowRoute()),
    itemCount: schemaItems.length,
    items: schemaItems,
  });

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl(homeRoute()) },
    { name: "Now" },
  ]);

  return (
    <>
      <JsonLd data={collectionPageSchema} />
      <JsonLd data={breadcrumbSchema} />

      <GridCard className="grid-width-3" crest={true} slot="hero">
        <GridCardSection className="surface-title-stage g3:col-start-1 g3:col-end-5 g3:row-start-1 g3:row-end-4 col-start-1 col-end-4 row-start-1 row-end-5">
          <div className="flex h-full flex-col justify-between gap-4">
            <p className="type-eyebrow flex items-center gap-2">
              <span className="card-eyebrow">Now</span>
              <Lozenge className="ornament-gilt" size={6} />
              <span className="tone-muted">Living Ledger</span>
            </p>

            <div className="space-y-3">
              <h1 className="tone-heading text-xl md:text-2xl">
                Now &amp; Lately
              </h1>
              <p className="tone-body text-sm leading-relaxed">
                An always-current snapshot of what we have been reading,
                watching, listening to, playing, and publishing across the
                archive.
              </p>
            </div>

            <div className="hero-footer flex items-center gap-4 pt-3">
              <IntentLink
                className="ui-meta-link type-eyebrow"
                href={activitiesRoute()}
                transitionTypes={[transitionTypes.section]}
              >
                <span>Full Activity Log</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </IntentLink>
            </div>
          </div>
        </GridCardSection>

        <GridCardSection className="surface-rail-panel g3:col-start-5 g3:col-end-7 g3:row-start-1 g3:row-end-4 relative col-start-1 col-end-4 row-start-5 row-end-7 flex flex-col items-center justify-center gap-4 text-center">
          <div className="flex w-full flex-col items-center gap-3">
            {ongoingActivities.length > 0 ? (
              <>
                <div className="space-y-1">
                  <p className="tone-heading font-serif text-2xl leading-none font-semibold">
                    {ongoingActivities.length}
                  </p>
                  <p className="type-eyebrow tone-muted">Under Way</p>
                </div>
                <Lozenge className="ornament-gilt mx-auto block" size={6} />
              </>
            ) : null}
            <div className="space-y-1">
              <p className="tone-heading font-serif text-2xl leading-none font-semibold">
                {totalActivities}
              </p>
              <p className="type-eyebrow tone-muted">Logged Entries</p>
            </div>
            <Lozenge className="ornament-gilt mx-auto block" size={6} />
            <div className="space-y-1">
              <p className="tone-heading font-serif text-2xl leading-none font-semibold">
                {postCount.totalDocs}
              </p>
              <p className="type-eyebrow tone-muted">Published Posts</p>
            </div>
          </div>
        </GridCardSection>
      </GridCard>

      <GridCardActivityLedger counts={counts} />

      {latestPosts.docs.length > 0 ? (
        <GridCard frameLabel="Recent Writing">
          {latestPosts.docs.map((post, index) => {
            if (!post.slug) {
              return null;
            }
            const dateLabel = formatShortDate(post.publishedAt);
            const rowClass = GRID_CARD_ROWS[index];

            return (
              <IntentLink
                className={cn(
                  "group ui-interactive col-start-1 col-end-4",
                  rowClass
                )}
                href={postRoute(post.slug)}
                key={post.id}
                transitionTypes={[transitionTypes.postDrillIn]}
              >
                <GridCardSection
                  className="surface-row relative flex h-full flex-col justify-center gap-1.5 px-4 py-3 pr-5"
                  flush={true}
                >
                  <p className="type-eyebrow flex items-center gap-2">
                    <span
                      className="card-eyebrow"
                      data-post-type={post.type || "article"}
                    >
                      {post.type || "article"}
                    </span>
                    {dateLabel ? (
                      <>
                        <Lozenge className="ornament-gilt" size={6} />
                        <span className="tone-muted">{dateLabel}</span>
                      </>
                    ) : null}
                  </p>
                  <h2 className="ui-drawn-title tone-heading line-clamp-2 font-serif text-base leading-snug font-semibold">
                    {post.title}
                  </h2>
                  <span aria-hidden="true" className="activity-spine" />
                </GridCardSection>
              </IntentLink>
            );
          })}
          {latestPosts.docs.length < 3 ? (
            <GridCardSection className="surface-rail-panel col-start-1 col-end-4 row-start-3 row-end-4 flex items-center justify-center">
              <IntentLink
                className="ui-meta-link type-eyebrow"
                href={postsRoute()}
                transitionTypes={[transitionTypes.section]}
              >
                <span>All Posts</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </IntentLink>
            </GridCardSection>
          ) : null}
        </GridCard>
      ) : null}

      <ActivitiesArchive activities={displayedActivities} />
    </>
  );
}

export default function NowPage() {
  return (
    <PublicPageBoundary skeleton="page">
      <NowPageContent />
    </PublicPageBoundary>
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "Now & Lately",
    description:
      "A living ledger of what Rafa and Jess Lyóvson have been reading, watching, listening to, playing, and writing lately.",
    canonicalPath: nowRoute(),
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow: "Living Ledger",
        title: "Now & Lately",
        meta: "Recent reading, watching, listening, playing & writing",
      }),
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      alt: "Now & Lately",
    },
  }),
};
