import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import { ActivitiesArchive } from "@/components/ActivitiesArchive";
import {
  GridCardActivityLedger,
  GridCardArchiveTitle,
} from "@/components/grid";
import { JsonLd } from "@/components/json-ld";
import { Pagination } from "@/components/Pagination";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import { ACTIVITIES_PER_PAGE } from "@/utilities/archive";
import { generateCollectionPageSchema } from "@/utilities/generate-json-ld";
import {
  getActivityKindCounts,
  getActivityYearCounts,
  getLatestActivities,
} from "@/utilities/get-activity";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import {
  absoluteUrl,
  activitiesPageRoute,
  activitiesRoute,
  activityUrl,
} from "@/utilities/routes";
import {
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

export const prefetch = "partial";

async function ActivitiesContent() {
  const [response, kindCounts, years] = await Promise.all([
    getLatestActivities(ACTIVITIES_PER_PAGE),
    getActivityKindCounts(),
    getActivityYearCounts(),
  ]);

  if (!response) {
    return notFound();
  }

  const { docs, page, totalDocs, totalPages } = response;

  const collectionPageSchema = generateCollectionPageSchema({
    name: "What we read, watch & play",
    description:
      "Browse reading, watching, listening, and playing activities logged by the Lyóvson family.",
    url: absoluteUrl(activitiesRoute()),
    itemCount: totalDocs,
    items: docs
      .map((activity) => {
        const url = activityUrl(activity);
        return url ? { url } : null;
      })
      .filter((item): item is { url: string } => item !== null),
  });

  return (
    <>
      <JsonLd data={collectionPageSchema} />
      <GridCardArchiveTitle
        description="Every book, film, show, album, game and match, newest first."
        eyebrow="Activities"
        status={`${totalDocs} ${totalDocs === 1 ? "entry" : "entries"}`}
        title="What we read, watch & play"
      />
      <GridCardActivityLedger kindCounts={kindCounts} years={years} />
      <ActivitiesArchive activities={docs} lead={true} />
      {totalPages > 1 && page ? (
        <Pagination
          getPageHref={(pageNumber) => activitiesPageRoute(pageNumber)}
          itemLabel={totalDocs === 1 ? "entry" : "entries"}
          page={page}
          totalItems={totalDocs}
          totalPages={totalPages}
        />
      ) : null}
    </>
  );
}

export default function Page() {
  return (
    <PublicPageBoundary skeleton="listing">
      <ActivitiesContent />
    </PublicPageBoundary>
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "Activities: What We Read, Watch & Play",
    description:
      "Browse reading, watching, listening, and playing activities logged by the Lyóvson family.",
    canonicalPath: activitiesRoute(),
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow: "Activities",
        title: "What we read, watch & play",
        meta: "Books · Movies · TV Shows · Games · Matches",
      }),
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      alt: "What we read, watch & play",
    },
  }),
};
