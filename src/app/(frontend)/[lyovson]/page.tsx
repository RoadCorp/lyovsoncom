import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import {
  GridCardActivitiesPreview,
  GridCardEmptyState,
  LYOVSON_ACTIVITIES_PREVIEW_RAIL_CLASS_NAME,
} from "@/components/grid";
import { JsonLd } from "@/components/json-ld";
import { Pagination } from "@/components/Pagination";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import { ACTIVITY_PREVIEW_LIMIT } from "@/utilities/activity-preview";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
  generatePersonSchema,
  generateProfilePageSchema,
} from "@/utilities/generate-json-ld";
import { getLatestLyovsonActivities } from "@/utilities/get-activity";
import { getLyovsonFeed } from "@/utilities/get-lyovson-feed";
import {
  getLyovsonDisplayName,
  getLyovsonPersonInput,
} from "@/utilities/lyovson-person";
import {
  absoluteUrl,
  homeRoute,
  lyovsonPageRoute,
  lyovsonRoute,
  postUrl,
} from "@/utilities/routes";
import { LyovsonFeedItems } from "./_components/lyovson-feed-items";
import { LYOVSON_ITEMS_PER_PAGE } from "./_utilities/constants";
import {
  buildLyovsonMetadata,
  buildLyovsonNotFoundMetadata,
} from "./_utilities/metadata";

export const prefetch = "partial";

interface PageProps {
  params: Promise<{ lyovson: string }>;
}

async function PageContent({ params }: PageProps) {
  const { lyovson: username } = await params;

  const [response, activities] = await Promise.all([
    getLyovsonFeed({
      username,
      filter: "posts",
      page: 1,
      limit: LYOVSON_ITEMS_PER_PAGE,
    }),
    getLatestLyovsonActivities(username, ACTIVITY_PREVIEW_LIMIT),
  ]);

  if (!response) {
    return notFound();
  }

  const { items, totalItems, totalPages, user } = response;
  const displayName = getLyovsonDisplayName(user, username);
  const profileUrl = absoluteUrl(lyovsonRoute(username));
  const personInput = getLyovsonPersonInput(user);
  const personSchema = personInput ? generatePersonSchema(personInput) : null;
  const profilePageSchema = personSchema
    ? generateProfilePageSchema({
        person: personSchema,
        description: user.quote || `Writing and activities by ${displayName}.`,
        url: profileUrl,
      })
    : null;
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl(homeRoute()) },
    { name: displayName },
  ]);

  const collectionPageSchema = generateCollectionPageSchema({
    name: `${displayName} - Posts`,
    description: `Published posts by ${displayName}.`,
    url: profileUrl,
    itemCount: totalItems,
    items: items
      .map((item) =>
        item.type === "post" && item.data.slug
          ? { url: postUrl(item.data.slug) }
          : null
      )
      .filter((item): item is { url: string } => item !== null),
  });

  return (
    <>
      <h1 className="sr-only">{displayName}</h1>
      <JsonLd
        data={
          profilePageSchema
            ? [profilePageSchema, collectionPageSchema, breadcrumbSchema]
            : [collectionPageSchema, breadcrumbSchema]
        }
      />
      {items.length > 0 ? (
        <LyovsonFeedItems items={items} />
      ) : (
        <GridCardEmptyState
          description={`No published posts found for ${displayName} yet.`}
          title="No Posts Yet"
        />
      )}
      <GridCardActivitiesPreview
        activities={activities}
        className={LYOVSON_ACTIVITIES_PREVIEW_RAIL_CLASS_NAME}
      />
      {totalPages > 1 ? (
        <Pagination
          getPageHref={(pageNumber) => lyovsonPageRoute(username, pageNumber)}
          page={1}
          totalPages={totalPages}
        />
      ) : null}
    </>
  );
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { lyovson: username } = await params;

  const response = await getLyovsonFeed({
    username,
    filter: "posts",
    page: 1,
    limit: LYOVSON_ITEMS_PER_PAGE,
  });

  if (!response) {
    return buildLyovsonNotFoundMetadata();
  }

  const name = getLyovsonDisplayName(response.user, username);
  // The profile mixes posts and activities; /[lyovson]/posts owns "Posts".
  const description = `Posts and activities by ${name}.`;

  return buildLyovsonMetadata({
    title: name,
    description,
    canonicalPath: lyovsonRoute(username),
  });
}

export default function Page(props: PageProps) {
  return (
    <PublicPageBoundary>
      <PageContent {...props} />
    </PublicPageBoundary>
  );
}
