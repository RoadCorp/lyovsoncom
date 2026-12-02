import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import { ViewTransition } from "react";
import { REFERENCE_TYPE_LABELS } from "@/collections/References/fields/type";
import { ArchiveItems, toArchiveItems } from "@/components/archive-items";
import {
  GRID_SLOTS,
  GridCardActivityLedger,
  GridCardActivityReview,
  GridCardHeroReference,
  GridCardReferences,
} from "@/components/grid";
// Imported directly: it renders RichText, which the client-safe grid barrel
// must not pull in.
import { GridCardActivityEntry } from "@/components/grid/card/activity/grid-card-activity-entry";
import { getActivityReference } from "@/components/grid/card/activity/shared";
import { MAX_VISIBLE_REFERENCES } from "@/components/grid/card/references/grid-card-references";
import { JsonLd } from "@/components/json-ld";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import type { Activity, Reference } from "@/payload-types";
import type { ActivityFilterType } from "@/utilities/activity-type";
import { ACTIVITY_FILTER_TYPES } from "@/utilities/activity-type";
import { ensureStaticParams } from "@/utilities/ensure-static-params";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "@/utilities/generate-json-ld";
import {
  getActivitiesByType,
  getActivityTypeCounts,
} from "@/utilities/get-activity";
import type { ReferenceHub } from "@/utilities/get-reference";
import {
  getReferenceHub,
  getReferenceSlugs,
  getShownReviews,
  hubHasOwnWords,
} from "@/utilities/get-reference";
import { formatMatchSummary, formatPlaceOrEventMeta } from "@/utilities/match";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import type { LinkedReference } from "@/utilities/reference-links";
import { getRelatedLists, makerNames } from "@/utilities/reference-links";
import {
  absoluteUrl,
  activitiesRoute,
  activityUrl,
  homeRoute,
  postUrl,
  referenceRoute,
} from "@/utilities/routes";
import {
  buildNotFoundMetadata,
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";
import { frontendViewTransitionClasses } from "@/utilities/view-transitions";

export const prefetch = "partial";

/** The "more of the same" card's legend, by what the Lyovsons did. */
const ALSO_LABELS: Record<ActivityFilterType, string> = {
  listen: "Also heard",
  play: "Also played",
  read: "Also read",
  watch: "Also watched",
  visit: "Also visited",
  learn: "Also learned",
};

// A hub with fewer cards than this beside its hero also gets the ledger, so
// a single entry isn't left alone on the page.
const SPARSE_HUB_CARDS = 3;

function isFilterType(
  type: Activity["activityType"]
): type is ActivityFilterType {
  return (ACTIVITY_FILTER_TYPES as readonly string[]).includes(type);
}

/**
 * What else the Lyovsons read, watched, heard or played, newest first: the
 * other references from the latest entries of this hub's first kind.
 */
async function getAlsoReferences(
  type: ActivityFilterType,
  referenceId: number
): Promise<Reference[]> {
  const { docs } = await getActivitiesByType(
    type,
    1,
    MAX_VISIBLE_REFERENCES * 2
  );
  const seen = new Set<number>([referenceId]);
  return docs
    .flatMap((activity) => {
      const other = getActivityReference(activity);
      if (!other?.slug || seen.has(other.id)) {
        return [];
      }
      seen.add(other.id);
      return [other];
    })
    .slice(0, MAX_VISIBLE_REFERENCES);
}

interface Args {
  params: Promise<{
    slug: string;
  }>;
}

/** "Book by Jim Butcher, 2000." */
function describeReference(reference: Reference) {
  const typeLabel = REFERENCE_TYPE_LABELS[reference.type] ?? "Reference";
  const richSummary =
    formatMatchSummary(reference) ?? formatPlaceOrEventMeta(reference);
  if (richSummary) {
    return `${typeLabel}: ${richSummary}.`;
  }
  const makers = makerNames(reference);
  const byline = makers ? ` by ${makers}` : "";
  const year = reference.year ? `, ${reference.year}` : "";
  return `${typeLabel}${byline}${year}.`;
}

function getHubDescription(reference: Reference) {
  return (
    reference.description ||
    `${describeReference(reference)} The Lyovsons' notes, reviews and writing on ${reference.title}.`
  );
}

function getHubItemUrls({ activities, posts }: ReferenceHub) {
  return [
    ...activities.map((activity) => activityUrl(activity)),
    ...posts.map((post) => (post.slug ? postUrl(post.slug) : null)),
  ].flatMap((url) => (url ? [{ url }] : []));
}

async function ReferencePageContent({ params: paramsPromise }: Args) {
  const { slug } = await paramsPromise;

  const hub = await getReferenceHub(slug);
  if (!hub) {
    return notFound();
  }
  const { activities, posts, reference } = hub;
  const url = absoluteUrl(referenceRoute(slug));
  const relatedLists = getRelatedLists(reference);
  const kind = activities[0]?.activityType;
  const alsoType = kind && isFilterType(kind) ? kind : null;
  const cardCount =
    activities.reduce(
      (count, activity) => count + 1 + getShownReviews(activity).length,
      0
    ) +
    relatedLists.length +
    posts.length;
  const [alsoReferences, counts] = await Promise.all([
    alsoType ? getAlsoReferences(alsoType, reference.id) : [],
    cardCount < SPARSE_HUB_CARDS ? getActivityTypeCounts() : null,
  ]);
  const itemUrls = getHubItemUrls(hub);

  const collectionSchema = generateCollectionPageSchema({
    name: reference.title,
    description: getHubDescription(reference),
    url,
    itemCount: itemUrls.length,
    items: itemUrls,
  });
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl(homeRoute()) },
    { name: "Activities", url: absoluteUrl(activitiesRoute()) },
    { name: reference.title },
  ]);

  return (
    <ViewTransition key={reference.id} {...frontendViewTransitionClasses.page}>
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbSchema} />

      <GridCardHeroReference reference={reference} />

      {activities.map((activity, index) => (
        <ActivityWithReviews
          activity={activity}
          className={index === 0 ? GRID_SLOTS.referenceFirstEntry : undefined}
          key={activity.id}
          referenceTitle={reference.title}
        />
      ))}

      {relatedLists.map(({ items, label }) => (
        <RelatedReferences items={items} key={label} label={label} />
      ))}

      <ArchiveItems items={toArchiveItems(posts, "post")} />

      {alsoType && alsoReferences.length > 0 ? (
        <GridCardReferences
          label={ALSO_LABELS[alsoType]}
          references={alsoReferences}
        />
      ) : null}
      {counts ? <GridCardActivityLedger counts={counts} /> : null}
    </ViewTransition>
  );
}

/** One list of linked references, three to a card. */
function RelatedReferences({
  items,
  label,
}: {
  items: LinkedReference[];
  label: string;
}) {
  const notes = Object.fromEntries(
    items.map(({ note, reference }) => [reference.id, note])
  );
  const cards: LinkedReference[][] = [];
  for (let start = 0; start < items.length; start += MAX_VISIBLE_REFERENCES) {
    cards.push(items.slice(start, start + MAX_VISIBLE_REFERENCES));
  }
  return cards.map((card) => (
    <GridCardReferences
      key={card[0].reference.id}
      label={label}
      notes={notes}
      references={card.map(({ reference }) => reference)}
    />
  ));
}

function ActivityWithReviews({
  activity,
  className,
  referenceTitle,
}: {
  activity: ReferenceHub["activities"][number];
  className?: string;
  referenceTitle: string;
}) {
  return (
    <>
      <GridCardActivityEntry
        activity={activity}
        className={className}
        referenceTitle={referenceTitle}
      />
      {getShownReviews(activity).map((review) => {
        const reviewerId =
          typeof review.lyovson === "object"
            ? review.lyovson.id
            : review.lyovson;
        return (
          <GridCardActivityReview
            key={`review-${activity.id}-${reviewerId}`}
            review={review}
          />
        );
      })}
    </>
  );
}

export async function generateStaticParams() {
  const references = await getReferenceSlugs();
  return ensureStaticParams(
    references.map(({ slug }) => ({ slug })),
    { slug: "__placeholder__" }
  );
}

export async function generateMetadata({
  params: paramsPromise,
}: Args): Promise<Metadata> {
  const { slug } = await paramsPromise;

  const hub = await getReferenceHub(slug);
  if (!hub) {
    return buildNotFoundMetadata({
      description: "The requested reference could not be found",
    });
  }
  const { reference } = hub;
  const image =
    reference.image && typeof reference.image === "object"
      ? reference.image
      : null;
  const makers = makerNames(reference);
  const richSummary =
    formatMatchSummary(reference) ?? formatPlaceOrEventMeta(reference);
  const typeLabel = REFERENCE_TYPE_LABELS[reference.type] ?? "Reference";
  const dynamicOgUrl = buildDynamicOgImageUrl({
    eyebrow: typeLabel,
    title: reference.title,
    meta:
      richSummary ||
      [makers, reference.year ? String(reference.year) : null]
        .filter(Boolean)
        .join(" · ") ||
      "Lyóvson Archive",
  });

  return buildSeoMetadata({
    title: makers ? `${reference.title} by ${makers}` : reference.title,
    description: getHubDescription(reference),
    canonicalPath: referenceRoute(slug),
    modifiedTime: reference.updatedAt,
    twitterCard: image?.url ? "summary" : "summary_large_image",
    image: image?.url
      ? {
          url: absoluteUrl(image.url),
          width: image.width || undefined,
          height: image.height || undefined,
          alt: reference.title,
        }
      : {
          url: dynamicOgUrl,
          width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
          height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
          alt: reference.title,
        },
    // Catalog facts alone are thin pages; links on them still count.
    ...(hubHasOwnWords(hub) ? {} : { robots: { index: false, follow: true } }),
  });
}

export default function ReferencePage(props: Args) {
  return (
    <PublicPageBoundary skeleton="reference">
      <ReferencePageContent {...props} />
    </PublicPageBoundary>
  );
}
