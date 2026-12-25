import type { MetadataRoute } from "next";
import type {
  Activity,
  Lyovson,
  Post,
  Project,
  Reference,
  Topic,
} from "@/payload-types";
import { ACTIVITY_FILTER_TYPES } from "@/utilities/activity-type";
import {
  ACTIVITIES_PER_PAGE,
  getIndexedPaginationPages,
  LYOVSON_ITEMS_PER_PAGE,
  POSTS_PER_PAGE,
  PROJECT_POSTS_PER_PAGE,
  TOPIC_POSTS_PER_PAGE,
} from "@/utilities/archive";
import { getLyovsonFeedCounts } from "@/utilities/get-lyovson-feed";
import { hubHasOwnWords } from "@/utilities/get-reference";
import {
  ACTIVITY_KIND_TYPES,
  getReferenceKindSlug,
} from "@/utilities/reference-taxonomy";
import { getRelationId, isPopulated } from "@/utilities/relations";
import {
  aboutRoute,
  absoluteUrl,
  activitiesKindRoute,
  activitiesPageRoute,
  activitiesRoute,
  activitiesTypeRoute,
  activitiesYearRoute,
  contactRoute,
  getActivityDateValue,
  lyovsonActivitiesPageRoute,
  lyovsonActivitiesRoute,
  lyovsonBioRoute,
  lyovsonContactRoute,
  lyovsonPageRoute,
  lyovsonPortfolioRoute,
  lyovsonPostsPageRoute,
  lyovsonPostsRoute,
  lyovsonRoute,
  nowRoute,
  postsPageRoute,
  postsRoute,
  postUrl,
  privacyPolicyRoute,
  projectPageRoute,
  projectsRoute,
  projectUrl,
  referencesRoute,
  referenceUrl,
  topicPageRoute,
  topicRoute,
  topicsRoute,
} from "@/utilities/routes";
import { getCanonicalSiteOrigin } from "@/utilities/site-config";

type Sitemap = MetadataRoute.Sitemap;
type ChangeFrequency = Sitemap[number]["changeFrequency"];

function sitemapEntry(
  url: string,
  lastModified: Date,
  changeFrequency: ChangeFrequency,
  priority: number
): Sitemap[number] {
  return { url, lastModified, changeFrequency, priority };
}

/** Indexable archive pages 2..N; page one is the archive route itself. */
function paginatedRoutes({
  changeFrequency = "weekly",
  lastModified,
  pageRoute,
  pageSize,
  priority,
  totalItems,
}: {
  changeFrequency?: ChangeFrequency;
  lastModified: Date;
  pageRoute: (pageNumber: number) => string;
  pageSize: number;
  priority: number;
  totalItems: number;
}): Sitemap {
  return getIndexedPaginationPages(totalItems, pageSize).map((pageNumber) =>
    sitemapEntry(
      absoluteUrl(pageRoute(pageNumber)),
      lastModified,
      changeFrequency,
      priority
    )
  );
}

export function getStaticRoutes(now: Date): Sitemap {
  return [
    // Homepage - highest priority. The bare origin (no trailing slash),
    // matching the layout canonical.
    sitemapEntry(getCanonicalSiteOrigin(), now, "daily", 1),
    // Main section pages - high priority
    sitemapEntry(absoluteUrl(postsRoute()), now, "daily", 0.9),
    sitemapEntry(absoluteUrl(activitiesRoute()), now, "daily", 0.9),
    sitemapEntry(absoluteUrl(referencesRoute()), now, "weekly", 0.8),
    sitemapEntry(absoluteUrl(projectsRoute()), now, "weekly", 0.9),
    sitemapEntry(absoluteUrl(topicsRoute()), now, "weekly", 0.8),
    sitemapEntry(absoluteUrl(nowRoute()), now, "daily", 0.8),
    sitemapEntry(absoluteUrl(aboutRoute()), now, "monthly", 0.7),
    sitemapEntry(absoluteUrl(contactRoute()), now, "monthly", 0.6),
    // Utility pages - AM stays a noindexed placeholder until written
    sitemapEntry(absoluteUrl(privacyPolicyRoute()), now, "yearly", 0.3),
    // The AI docs page stays out: it is noindex and disallowed in robots.txt.
    // API endpoints stay out of the sitemap to prevent crawler-induced
    // database wake-ups; the API docs remain accessible.
  ];
}

function getSlugFromRelation(
  relation: unknown,
  idToSlugMap: Map<string, string>
) {
  if (typeof relation === "object" && relation !== null && "slug" in relation) {
    const slug = relation.slug;
    if (typeof slug === "string" && slug.length > 0) {
      return slug;
    }
  }

  if (typeof relation === "number" || typeof relation === "string") {
    return idToSlugMap.get(String(relation));
  }

  return null;
}

function getSlugsById(docs: (Project | Topic)[]) {
  const slugsById = new Map<string, string>();
  for (const doc of docs) {
    if (doc?.id && doc.slug) {
      slugsById.set(String(doc.id), doc.slug);
    }
  }
  return slugsById;
}

function increment(counts: Map<string, number>, key: string) {
  counts.set(key, (counts.get(key) || 0) + 1);
}

/** Published post counts per project and topic slug, for archive pagination. */
function countPostsBySlug(posts: Post[], projects: Project[], topics: Topic[]) {
  const projectSlugById = getSlugsById(projects);
  const topicSlugById = getSlugsById(topics);
  const projectPostCounts = new Map<string, number>();
  const topicPostCounts = new Map<string, number>();

  for (const post of posts) {
    const projectSlug = getSlugFromRelation(post?.project, projectSlugById);
    if (projectSlug) {
      increment(projectPostCounts, projectSlug);
    }

    const topicRelations = Array.isArray(post?.topics) ? post.topics : [];
    for (const topicRelation of topicRelations) {
      const topicSlug = getSlugFromRelation(topicRelation, topicSlugById);
      if (topicSlug) {
        increment(topicPostCounts, topicSlug);
      }
    }
  }

  return { projectPostCounts, topicPostCounts };
}

function getPostRoutes(posts: Post[], now: Date): Sitemap {
  const routes: Sitemap = [];
  for (const post of posts) {
    if (post?.slug) {
      // Articles change less frequently after publication.
      routes.push(
        sitemapEntry(
          postUrl(post.slug),
          new Date(post.updatedAt),
          "monthly",
          0.8
        )
      );
    }
  }

  routes.push(
    ...paginatedRoutes({
      pageRoute: postsPageRoute,
      totalItems: posts.length,
      pageSize: POSTS_PER_PAGE,
      lastModified: now,
      priority: 0.6,
    })
  );
  return routes;
}

function getProjectRoutes(
  projects: Project[],
  postCounts: Map<string, number>
): Sitemap {
  return projects.flatMap((project) => {
    if (!project?.slug) {
      return [];
    }
    const { slug } = project;
    const lastModified = new Date(project.updatedAt);

    return [
      sitemapEntry(projectUrl(slug), lastModified, "weekly", 0.9),
      ...paginatedRoutes({
        pageRoute: (pageNumber) => projectPageRoute(slug, pageNumber),
        totalItems: postCounts.get(slug) || 0,
        pageSize: PROJECT_POSTS_PER_PAGE,
        lastModified,
        priority: 0.6,
      }),
    ];
  });
}

function getTopicRoutes(
  topics: Topic[],
  postCounts: Map<string, number>
): Sitemap {
  return topics.flatMap((topic) => {
    // A topic without posts is noindex, so it stays out of the sitemap.
    if (!(topic?.slug && postCounts.get(topic.slug))) {
      return [];
    }
    const { slug } = topic;
    const lastModified = new Date(topic.updatedAt);

    return [
      sitemapEntry(absoluteUrl(topicRoute(slug)), lastModified, "monthly", 0.7),
      ...paginatedRoutes({
        pageRoute: (pageNumber) => topicPageRoute(slug, pageNumber),
        totalItems: postCounts.get(slug) || 0,
        pageSize: TOPIC_POSTS_PER_PAGE,
        lastModified,
        changeFrequency: "monthly",
        priority: 0.5,
      }),
    ];
  });
}

// Activities live on their reference hubs; getReferenceRoutes lists those.
function getActivityRoutes(activities: Activity[], now: Date): Sitemap {
  // A type's archive is listed once it has a public entry; an empty one is
  // a placeholder, kept out of the index (getActivityTypeMetadata).
  const loggedTypes = new Set(
    activities.map((activity) => activity.activityType)
  );
  const loggedKinds = new Set(
    activities
      .map((activity) =>
        typeof activity.reference === "object" ? activity.reference?.type : null
      )
      .filter(Boolean)
  );
  const loggedYears = new Set(
    activities
      .map((activity) => {
        const raw = getActivityDateValue(activity);
        if (!raw) {
          return null;
        }
        const year = new Date(raw).getUTCFullYear();
        return Number.isFinite(year) ? year : null;
      })
      .filter((year): year is number => year !== null)
  );
  const routes: Sitemap = [
    ...ACTIVITY_KIND_TYPES.filter((kind) => loggedKinds.has(kind)).map((kind) =>
      sitemapEntry(
        absoluteUrl(activitiesKindRoute(getReferenceKindSlug(kind))),
        now,
        "daily",
        0.8
      )
    ),
    ...[...loggedYears]
      .sort((a, b) => b - a)
      .map((year) =>
        sitemapEntry(absoluteUrl(activitiesYearRoute(year)), now, "weekly", 0.7)
      ),
    ...ACTIVITY_FILTER_TYPES.filter((type) => loggedTypes.has(type)).map(
      (type) =>
        sitemapEntry(absoluteUrl(activitiesTypeRoute(type)), now, "daily", 0.75)
    ),
  ];
  routes.push(
    ...paginatedRoutes({
      pageRoute: activitiesPageRoute,
      totalItems: activities.length,
      pageSize: ACTIVITIES_PER_PAGE,
      lastModified: now,
      priority: 0.6,
    })
  );
  return routes;
}

/** The newest edit among a hub's reference and what it lists. */
function hubLastModified(
  reference: Reference,
  activities: Activity[],
  posts: Post[]
) {
  const citingPosts = posts.filter((post) =>
    [...(post.reference ?? []), ...(post.references ?? [])].some(
      (relation) => getRelationId(relation) === reference.id
    )
  );
  const dates = [
    reference.updatedAt,
    ...activities.map((activity) => activity.updatedAt),
    // Posts count from publication: an edit to one redates its own page only.
    ...citingPosts.map((post) => post.publishedAt ?? post.createdAt),
  ];
  return new Date(Math.max(...dates.map((date) => new Date(date).getTime())));
}

/** Only hubs with the Lyovsons' own words; the rest are noindex. */
function getReferenceRoutes(activities: Activity[], posts: Post[]): Sitemap {
  const hubs = new Map<
    number,
    { activities: Activity[]; reference: Reference }
  >();
  for (const activity of activities) {
    const { reference } = activity;
    if (isPopulated(reference)) {
      const hub = hubs.get(reference.id) ?? { activities: [], reference };
      hub.activities.push(activity);
      hubs.set(reference.id, hub);
    }
  }

  return [...hubs.values()].flatMap((hub) =>
    hub.reference.slug && hubHasOwnWords(hub)
      ? [
          sitemapEntry(
            referenceUrl(hub.reference.slug),
            hubLastModified(hub.reference, hub.activities, posts),
            "weekly",
            0.8
          ),
        ]
      : []
  );
}

async function getLyovsonRoutes(
  username: string,
  lastModified: Date,
  hasPortfolio: boolean
): Promise<Sitemap> {
  const counts = await getLyovsonFeedCounts(username);
  const archives: [(pageNumber: number) => string, number, number][] = [
    // /{username}/page/N paginates posts, not the mixed feed.
    [
      (pageNumber) => lyovsonPageRoute(username, pageNumber),
      counts?.posts || 0,
      0.65,
    ],
    [
      (pageNumber) => lyovsonPostsPageRoute(username, pageNumber),
      counts?.posts || 0,
      0.55,
    ],
    [
      (pageNumber) => lyovsonActivitiesPageRoute(username, pageNumber),
      counts?.activities || 0,
      0.55,
    ],
  ];

  return [
    sitemapEntry(
      absoluteUrl(lyovsonRoute(username)),
      lastModified,
      "weekly",
      0.8
    ),
    sitemapEntry(
      absoluteUrl(lyovsonBioRoute(username)),
      lastModified,
      "monthly",
      0.7
    ),
    // An empty portfolio is noindex, so it stays out of the sitemap.
    ...(hasPortfolio
      ? [
          sitemapEntry(
            absoluteUrl(lyovsonPortfolioRoute(username)),
            lastModified,
            "weekly",
            0.7
          ),
        ]
      : []),
    sitemapEntry(
      absoluteUrl(lyovsonContactRoute(username)),
      lastModified,
      "monthly",
      0.6
    ),
    sitemapEntry(
      absoluteUrl(lyovsonPostsRoute(username)),
      lastModified,
      "weekly",
      0.75
    ),
    sitemapEntry(
      absoluteUrl(lyovsonActivitiesRoute(username)),
      lastModified,
      "weekly",
      0.75
    ),
    ...archives.flatMap(([pageRoute, totalItems, priority]) =>
      paginatedRoutes({
        pageRoute,
        totalItems,
        pageSize: LYOVSON_ITEMS_PER_PAGE,
        lastModified,
        priority,
      })
    ),
  ];
}

/** Author pages discovered from the CMS. */
async function getAllLyovsonRoutes(
  lyovsons: Lyovson[],
  projects: Project[],
  now: Date
): Promise<Sitemap> {
  const credited = new Set(
    projects.flatMap((project) => (project.people ?? []).map(getRelationId))
  );
  const routeGroups = await Promise.all(
    lyovsons
      .filter((lyovson) => Boolean(lyovson?.username))
      .map((lyovson) =>
        getLyovsonRoutes(
          lyovson.username,
          lyovson.updatedAt ? new Date(lyovson.updatedAt) : now,
          credited.has(lyovson.id)
        )
      )
  );
  return routeGroups.flat();
}

export async function getContentRoutes(
  {
    activities,
    lyovsons,
    posts,
    projects,
    topics,
  }: {
    activities: Activity[];
    lyovsons: Lyovson[];
    posts: Post[];
    projects: Project[];
    topics: Topic[];
  },
  now: Date
): Promise<Sitemap> {
  const { projectPostCounts, topicPostCounts } = countPostsBySlug(
    posts,
    projects,
    topics
  );

  return [
    ...getPostRoutes(posts, now),
    ...getProjectRoutes(projects, projectPostCounts),
    ...getTopicRoutes(topics, topicPostCounts),
    ...getActivityRoutes(activities, now),
    ...getReferenceRoutes(activities, posts),
    ...(await getAllLyovsonRoutes(lyovsons, projects, now)),
  ];
}
