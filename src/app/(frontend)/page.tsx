import type { Metadata } from "next/types";
import { CollectionArchive } from "@/components/CollectionArchive";
import {
  GridCardActivitiesPreview,
  HOME_ACTIVITIES_PREVIEW_PAGINATION_CLASS_NAME,
  HOME_ACTIVITIES_PREVIEW_RAIL_CLASS_NAME,
} from "@/components/grid";
import { JsonLd } from "@/components/json-ld";
import { Pagination } from "@/components/Pagination";
import { ACTIVITY_PREVIEW_LIMIT } from "@/utilities/activity-preview";
import { POSTS_PER_PAGE } from "@/utilities/archive";
import { generateCollectionPageSchema } from "@/utilities/generate-json-ld";
import { getLatestActivities } from "@/utilities/get-activity";
import { getLatestPosts } from "@/utilities/get-post";
import {
  absoluteUrl,
  homepageRoute,
  homeRoute,
  postUrl,
} from "@/utilities/routes";
import { buildSeoMetadata } from "@/utilities/seo-metadata";
import { getSocialTitle } from "@/utilities/site-config";

export const prefetch = "partial";

const HOME_TITLE = "Latest Posts";

export default async function Page() {
  const [postResponse, activityResponse] = await Promise.all([
    getLatestPosts(POSTS_PER_PAGE),
    getLatestActivities(ACTIVITY_PREVIEW_LIMIT),
  ]);
  const { docs, totalDocs, totalPages } = postResponse;
  const hasActivitiesPreview = activityResponse.docs.length > 0;

  const collectionPageSchema = generateCollectionPageSchema({
    name: HOME_TITLE,
    description:
      "Latest posts and articles from Lyovson.com covering programming, design, philosophy, technology, and creative projects.",
    url: absoluteUrl(homeRoute()),
    itemCount: totalDocs,
    items: docs
      .filter((post) => post.slug)
      .map((post) => ({ url: postUrl(post.slug as string) })),
  });

  return (
    <>
      <h1 className="sr-only">Lyóvson.com - Latest Posts</h1>
      <JsonLd data={collectionPageSchema} />
      <CollectionArchive lead={true} posts={docs} />
      <GridCardActivitiesPreview
        activities={activityResponse.docs}
        className={HOME_ACTIVITIES_PREVIEW_RAIL_CLASS_NAME}
      />
      {totalPages > 1 ? (
        <Pagination
          className={
            hasActivitiesPreview
              ? HOME_ACTIVITIES_PREVIEW_PAGINATION_CLASS_NAME
              : undefined
          }
          getPageHref={(pageNumber) => homepageRoute(pageNumber)}
          page={1}
          totalPages={totalPages}
        />
      ) : null}
    </>
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: HOME_TITLE,
    description:
      "Latest posts and articles from Lyóvson.com covering programming, design, philosophy, technology, and creative projects by Rafa and Jess Lyóvson.",
    canonicalPath: homeRoute(),
    keywords: [
      "latest posts",
      "articles",
      "Rafa Lyóvson",
      "Jess Lyóvson",
      "programming",
      "writing",
      "design",
      "philosophy",
      "research",
      "projects",
      "technology",
      "blog",
    ],
    image: {
      url: "/og-image.png",
      width: 1200,
      height: 630,
      alt: "Latest Posts",
    },
  }),
  title: {
    absolute: getSocialTitle(HOME_TITLE),
  },
};
