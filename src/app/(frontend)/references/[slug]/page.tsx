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
  generateReferenceAboutSchema,
} from "@/utilities/generate-json-ld";
import {
  getActivitiesByKind,
  getActivitiesByType,
  getActivityKindCounts,
  getActivityYearCounts,
} from "@/utilities/get-activity";
import type { ReferenceHub } from "@/utilities/get-reference";
import {
  getReferenceHub,
  getReferenceSlugs,
  getShownReviews,
  hubHasOwnWords,
} from "@/utilities/get-reference";
import { getLyovsonPersonInput } from "@/utilities/lyovson-person";
import { formatMatchSummary, formatPlaceOrEventMeta } from "@/utilities/match";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import type { LinkedReference } from "@/utilities/reference-links";
import { getRelatedLists, makerNames } from "@/utilities/reference-links";
import {
  getReferenceMeta,
  getRevisitActivityIds,
} from "@/utilities/reference-taxonomy";
import {
  absoluteUrl,
  activityUrl,
  homeRoute,
  postUrl,
  referenceRoute,
  referencesRoute,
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

function collectUniqueOtherReferences(
  activities: Activity[],
  excludeId: number
): Reference[] {
  const seen = new Set<number>([excludeId]);
  return activities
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

/**
 * Prefer other logged works of the same reference kind ("More Books",
 * "More Matches"), falling back to the same activity verb ("Also watched")
 * when fewer than three entries exist for this kind.
 */
async function getAlsoReferences(
  reference: Reference,
  verb: ActivityFilterType | null
): Promise<{ label: string; references: Reference[] } | null> {
  const meta = getReferenceMeta(reference.type);
  if (meta.role === "experience" && reference.type !== "other") {
    const { docs } = await getActivitiesByKind(
      reference.type,
      1,
      MAX_VISIBLE_REFERENCES * 2
    );
    const sameKind = collectUniqueOtherReferences(docs, reference.id);
    if (sameKind.length > 0) {
      return {
        label: `More ${meta.pluralLabel}`,
        references: sameKind,
      };
    }
  }

  if (!verb) {
    return null;
  }

  const { docs } = await getActivitiesByType(
    verb,
    1,
    MAX_VISIBLE_REFERENCES * 2
  );
  const sameVerb = collectUniqueOtherReferences(docs, reference.id);
  return sameVerb.length > 0
    ? { label: ALSO_LABELS[verb], references: sameVerb }
    : null;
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

const MIN_META_DESCRIPTION_LENGTH = 55;

function getHubDescription(reference: Reference) {
  const custom = reference.description?.trim();
  if (custom && custom.length >= MIN_META_DESCRIPTION_LENGTH) {
    return custom;
  }
  const suffix = `The Lyóvsons' notes, reviews, and writing on ${reference.title}.`;
  if (custom) {
    return custom.endsWith(".")
      ? `${custom} ${suffix}`
      : `${custom}. ${suffix}`;
  }
  return `${describeReference(reference)} ${suffix}`;
}

function getReferenceSeoTitle(reference: Reference, makers: string | null) {
  if (!makers) {
    return reference.title;
  }
  if (reference.type === "match") {
    return `${reference.title} — ${makers}`;
  }
  return `${reference.title} by ${makers}`;
}

function collectSchemaReviews(activities: Activity[]) {
  return activities.flatMap((activity) =>
    getShownReviews(activity).flatMap((review) => {
      if (typeof review.lyovson !== "object" || !review.lyovson) {
        return [];
      }
      const author = getLyovsonPersonInput(review.lyovson);
      if (!author) {
        return [];
      }
      return [
        {
          author,
          datePublished:
            activity.finishedAt ||
            activity.startedAt ||
            activity.publishedAt ||
            undefined,
          note: review.note,
          rating: review.rating,
        },
      ];
    })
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
  const { activities, loggedPartIds, posts, reference } = hub;
  const url = absoluteUrl(referenceRoute(slug));
  const loggedPartSet = new Set(loggedPartIds);
  const relatedLists = getRelatedLists(reference).map((list) => {
    if (reference.type !== "series" || list.label !== "In this series") {
      return list;
    }
    return {
      ...list,
      items: list.items.map((item) => {
        if (!loggedPartSet.has(item.reference.id)) {
          return item;
        }
        return {
          ...item,
          note: item.note ? `${item.note} · Logged` : "Logged",
        };
      }),
    };
  });
  const seriesPartsList =
    reference.type === "series"
      ? relatedLists.find((list) => list.label === "In this series")
      : null;
  const seriesProgress =
    seriesPartsList && seriesPartsList.items.length > 0
      ? {
          logged: seriesPartsList.items.filter((item) =>
            loggedPartSet.has(item.reference.id)
          ).length,
          total: seriesPartsList.items.length,
        }
      : null;
  const revisitIds = getRevisitActivityIds(activities);
  const kind = activities[0]?.activityType;
  const alsoType = kind && isFilterType(kind) ? kind : null;
  const cardCount =
    activities.reduce(
      (count, activity) => count + 1 + getShownReviews(activity).length,
      0
    ) +
    relatedLists.length +
    posts.length;
  const isSparseHub = cardCount < SPARSE_HUB_CARDS;
  const [alsoSection, kindCounts, years] = await Promise.all([
    getAlsoReferences(reference, alsoType),
    isSparseHub ? getActivityKindCounts() : null,
    isSparseHub ? getActivityYearCounts() : null,
  ]);
  const itemUrls = getHubItemUrls(hub);
  const referenceImage =
    reference.image && typeof reference.image === "object"
      ? reference.image
      : null;
  const aboutSchema = generateReferenceAboutSchema({
    description: getHubDescription(reference),
    imageUrl: referenceImage?.url ? absoluteUrl(referenceImage.url) : undefined,
    makers: makerNames(reference),
    reference,
    reviews: collectSchemaReviews(activities),
    url,
  });

  const collectionSchema = generateCollectionPageSchema({
    name: reference.title,
    description: getHubDescription(reference),
    url,
    about: aboutSchema,
    itemCount: itemUrls.length,
    items: itemUrls,
  });
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl(homeRoute()) },
    { name: "References", url: absoluteUrl(referencesRoute()) },
    { name: reference.title },
  ]);

  return (
    <ViewTransition key={reference.id} {...frontendViewTransitionClasses.page}>
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbSchema} />

      <GridCardHeroReference
        reference={reference}
        seriesProgress={seriesProgress}
      />

      {activities.map((activity, index) => (
        <ActivityWithReviews
          activity={activity}
          className={index === 0 ? GRID_SLOTS.referenceFirstEntry : undefined}
          key={activity.id}
          referenceTitle={reference.title}
          revisit={revisitIds.has(activity.id)}
        />
      ))}

      {relatedLists.map(({ items, label }) => (
        <RelatedReferences items={items} key={label} label={label} />
      ))}

      <ArchiveItems items={toArchiveItems(posts, "post")} />

      {alsoSection ? (
        <GridCardReferences
          label={alsoSection.label}
          references={alsoSection.references}
        />
      ) : null}
      {kindCounts ? (
        <GridCardActivityLedger
          kindCounts={kindCounts}
          years={years ?? undefined}
        />
      ) : null}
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
  revisit,
}: {
  activity: ReferenceHub["activities"][number];
  className?: string;
  referenceTitle: string;
  revisit?: boolean;
}) {
  return (
    <>
      <GridCardActivityEntry
        activity={activity}
        className={className}
        referenceTitle={referenceTitle}
        revisit={revisit}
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
    title: getReferenceSeoTitle(reference, makers),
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
