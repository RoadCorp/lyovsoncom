import { cacheLife, cacheTag } from "next/cache";
import type { Activity, Lyovson, Post, Project, Topic } from "@/payload-types";
import {
  publicActivitiesWhere,
  publishedPostsWhere,
} from "@/utilities/content-queries";
import { getPayloadClient } from "@/utilities/payload-client";

export async function getSitemapData() {
  "use cache";
  cacheTag("sitemap");
  cacheTag("posts");
  cacheTag("projects");
  cacheTag("topics");
  cacheTag("activities");
  cacheTag("references");
  cacheTag("lyovsons");
  cacheLife("sitemap");

  const payload = await getPayloadClient();

  const [posts, projects, topics, activities, lyovsons] = await Promise.all([
    payload.find({
      collection: "posts",
      overrideAccess: false,
      pagination: false,
      where: publishedPostsWhere(),
      depth: 0,
      select: {
        id: true,
        slug: true,
        updatedAt: true,
        createdAt: true,
        publishedAt: true,
        project: true,
        topics: true,
        reference: true,
        references: true,
      },
    }),
    payload.find({
      collection: "projects",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      select: {
        id: true,
        slug: true,
        updatedAt: true,
        people: true,
      },
    }),
    payload.find({
      collection: "topics",
      depth: 0,
      overrideAccess: false,
      pagination: false,
      select: {
        id: true,
        slug: true,
        updatedAt: true,
      },
    }),
    payload.find({
      collection: "activities",
      depth: 1,
      overrideAccess: false,
      pagination: false,
      populate: { references: { type: true, slug: true, updatedAt: true } },
      where: publicActivitiesWhere(),
      select: {
        activityType: true,
        reference: true,
        // A reference page is indexed for the words written about it.
        notes: true,
        reviews: true,
        slug: true,
        updatedAt: true,
        finishedAt: true,
        startedAt: true,
        publishedAt: true,
      },
    }),
    payload.find({
      collection: "lyovsons",
      depth: 0,
      overrideAccess: true,
      pagination: false,
      select: {
        username: true,
        updatedAt: true,
      },
    }),
  ]);

  return {
    posts: posts.docs as Post[],
    projects: projects.docs as Project[],
    topics: topics.docs as Topic[],
    activities: activities.docs as Activity[],
    lyovsons: lyovsons.docs as Lyovson[],
  };
}
