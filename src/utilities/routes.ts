import type { Route } from "next";
import { getCanonicalSiteOrigin } from "./site-config";

interface ActivityPathInput {
  finishedAt?: string | null;
  publishedAt?: string | null;
  slug?: string | null;
  startedAt?: string | null;
}

/** An activity lives as a row on its reference's hub page. */
interface ActivityLinkInput {
  id: number;
  reference?: number | { slug?: string | null } | null;
}

const UNKNOWN_ACTIVITY_DATE_SLUG = "unknown";

export const transitionTypes = {
  drillIn: "drill-in",
  // In-page links back to an archive; the shared image and title morph back.
  navBack: "nav-back",
  section: "section",
  navMode: "nav-mode",
  postDrillIn: "post-drill-in",
  paginationNext: "pagination-next",
  paginationPrev: "pagination-prev",
  searchSubmit: "search-submit",
} as const;

export const PRIMARY_LYOVSONS = ["rafa", "jess"] as const;

export type AppTransitionType =
  (typeof transitionTypes)[keyof typeof transitionTypes];

function typedRoute<T extends string>(value: T): Route<T> {
  return value as Route<T>;
}

export function getActivityDateValue(
  activity: ActivityPathInput
): string | null {
  return (
    activity.finishedAt || activity.startedAt || activity.publishedAt || null
  );
}

export function getActivityDateSlug(activity: ActivityPathInput): string {
  const dateValue = getActivityDateValue(activity);

  if (!dateValue) {
    return UNKNOWN_ACTIVITY_DATE_SLUG;
  }

  const dateObject = new Date(dateValue);
  if (Number.isNaN(dateObject.getTime())) {
    return UNKNOWN_ACTIVITY_DATE_SLUG;
  }

  const month = String(dateObject.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dateObject.getUTCDate()).padStart(2, "0");
  const year = String(dateObject.getUTCFullYear()).slice(-2);

  return `${month}-${day}-${year}`;
}

export function homeRoute() {
  return typedRoute("/");
}

export function aboutRoute() {
  return typedRoute("/about");
}

export function nowRoute() {
  return typedRoute("/now");
}

export function contactRoute() {
  return typedRoute("/contact");
}

/** The anchor of /contact's "Follow & Feeds" card, where readers subscribe. */
export const FOLLOW_AND_FEEDS_ID = "follow-and-feeds";

export function subscribeRoute() {
  return `${contactRoute()}#${FOLLOW_AND_FEEDS_ID}`;
}

export function privacyPolicyRoute() {
  return typedRoute("/privacy-policy");
}

export function homepageRoute(pageNumber: number) {
  return pageNumber <= 1 ? homeRoute() : typedRoute(`/page/${pageNumber}`);
}

export function postsRoute() {
  return typedRoute("/posts");
}

export function postRoute(slug: string) {
  return typedRoute(`/posts/${slug}`);
}

export function postUrl(slug: string) {
  return absoluteUrl(postRoute(slug));
}

export function postsPageRoute(pageNumber: number) {
  return pageNumber <= 1
    ? postsRoute()
    : typedRoute(`/posts/page/${pageNumber}`);
}

export function postsTypeRoute(postType: string) {
  return typedRoute(`/posts/type/${postType}`);
}

export function postsTypePageRoute(postType: string, pageNumber: number) {
  return pageNumber <= 1
    ? postsTypeRoute(postType)
    : typedRoute(`/posts/type/${postType}/page/${pageNumber}`);
}

export function activitiesRoute() {
  return typedRoute("/activities");
}

/** The id of an activity's row on its reference hub. */
export function activityAnchor(activity: { id: number }) {
  return `activity-${activity.id}`;
}

export function activityRoute(activity: ActivityLinkInput) {
  const referenceSlug =
    typeof activity.reference === "object" ? activity.reference?.slug : null;
  if (!referenceSlug) {
    return null;
  }

  return typedRoute(
    `${referenceRoute(referenceSlug)}#${activityAnchor(activity)}`
  );
}

/** The pre-hub activity URL, kept only to redirect it. */
export function legacyActivityPath(activity: ActivityPathInput) {
  if (!activity.slug) {
    return null;
  }

  return `${getActivityDateSlug(activity)}/${activity.slug}` as const;
}

export function activityUrl(activity: ActivityLinkInput) {
  const route = activityRoute(activity);
  return route ? absoluteUrl(route) : null;
}

export function activitiesPageRoute(pageNumber: number) {
  return pageNumber <= 1
    ? activitiesRoute()
    : typedRoute(`/activities/page/${pageNumber}`);
}

export function activitiesTypeRoute(activityType: string) {
  return typedRoute(`/activities/type/${activityType}`);
}

export function activitiesTypePageRoute(
  activityType: string,
  pageNumber: number
) {
  return pageNumber <= 1
    ? activitiesTypeRoute(activityType)
    : typedRoute(`/activities/type/${activityType}/page/${pageNumber}`);
}

export function activitiesKindRoute(kindSlug: string) {
  return typedRoute(`/activities/kind/${kindSlug}`);
}

export function activitiesKindPageRoute(kindSlug: string, pageNumber: number) {
  return pageNumber <= 1
    ? activitiesKindRoute(kindSlug)
    : typedRoute(`/activities/kind/${kindSlug}/page/${pageNumber}`);
}

export function activitiesYearRoute(year: number | string) {
  return typedRoute(`/activities/year/${year}`);
}

export function activitiesYearPageRoute(
  year: number | string,
  pageNumber: number
) {
  return pageNumber <= 1
    ? activitiesYearRoute(year)
    : typedRoute(`/activities/year/${year}/page/${pageNumber}`);
}

export function referencesRoute() {
  return typedRoute("/references");
}

export function referenceRoute(slug: string) {
  return typedRoute(`/references/${slug}`);
}

export function referenceUrl(slug: string) {
  return absoluteUrl(referenceRoute(slug));
}

export function projectsRoute() {
  return typedRoute("/projects");
}

export function projectRoute(slug: string) {
  return typedRoute(`/projects/${slug}`);
}

export function projectUrl(slug: string) {
  return absoluteUrl(projectRoute(slug));
}

export function projectPageRoute(projectSlug: string, pageNumber: number) {
  return pageNumber <= 1
    ? projectRoute(projectSlug)
    : typedRoute(`/projects/${projectSlug}/page/${pageNumber}`);
}

export function topicsRoute() {
  return typedRoute("/topics");
}

export function topicRoute(slug: string) {
  return typedRoute(`/topics/${slug}`);
}

export function topicPageRoute(topicSlug: string, pageNumber: number) {
  return pageNumber <= 1
    ? topicRoute(topicSlug)
    : typedRoute(`/topics/${topicSlug}/page/${pageNumber}`);
}

export function lyovsonRoute(username: string) {
  return typedRoute(`/${username}`);
}

export function lyovsonBioRoute(username: string) {
  return typedRoute(`/${username}/bio`);
}

export function lyovsonContactRoute(username: string) {
  return typedRoute(`/${username}/contact`);
}

export function lyovsonPortfolioRoute(username: string) {
  return typedRoute(`/${username}/portfolio`);
}

export function lyovsonPostsRoute(username: string) {
  return typedRoute(`/${username}/posts`);
}

export function lyovsonPostsPageRoute(username: string, pageNumber: number) {
  return pageNumber <= 1
    ? lyovsonPostsRoute(username)
    : typedRoute(`/${username}/posts/page/${pageNumber}`);
}

export function lyovsonActivitiesRoute(username: string) {
  return typedRoute(`/${username}/activities`);
}

export function lyovsonActivitiesPageRoute(
  username: string,
  pageNumber: number
) {
  return pageNumber <= 1
    ? lyovsonActivitiesRoute(username)
    : typedRoute(`/${username}/activities/page/${pageNumber}`);
}

export function lyovsonActivitiesTypeRoute(
  username: string,
  activityType: string
) {
  return typedRoute(`/${username}/activities/type/${activityType}`);
}

export function lyovsonActivitiesTypePageRoute(
  username: string,
  activityType: string,
  pageNumber: number
) {
  return pageNumber <= 1
    ? lyovsonActivitiesTypeRoute(username, activityType)
    : typedRoute(
        `/${username}/activities/type/${activityType}/page/${pageNumber}`
      );
}

export function lyovsonActivitiesKindRoute(username: string, kindSlug: string) {
  return typedRoute(`/${username}/activities/kind/${kindSlug}`);
}

export function lyovsonActivitiesKindPageRoute(
  username: string,
  kindSlug: string,
  pageNumber: number
) {
  return pageNumber <= 1
    ? lyovsonActivitiesKindRoute(username, kindSlug)
    : typedRoute(`/${username}/activities/kind/${kindSlug}/page/${pageNumber}`);
}

export function lyovsonPageRoute(username: string, pageNumber: number) {
  return pageNumber <= 1
    ? lyovsonRoute(username)
    : typedRoute(`/${username}/page/${pageNumber}`);
}

function searchRoute() {
  return typedRoute("/search");
}

function lyovsonSearchRoute(username: string) {
  return typedRoute(`/${username}/search`);
}

function searchPageRoute(scopeUsername?: string | null) {
  return scopeUsername ? lyovsonSearchRoute(scopeUsername) : searchRoute();
}

export function searchHref(
  query: string,
  options?: { scopeUsername?: string | null }
) {
  const params = new URLSearchParams({ q: query });
  const route = searchPageRoute(options?.scopeUsername);
  return `${route}?${params.toString()}` as `${Route<string>}?${string}`;
}

/** The single owner of canonical absolute URLs; the bare origin lives in site-config. */
export function absoluteUrl(path: Route<string> | string) {
  return new URL(String(path), getCanonicalSiteOrigin()).toString();
}

export function postReferenceRoute(relationTo: string, slug: string) {
  if (relationTo !== "posts") {
    return null;
  }

  return postRoute(slug);
}
