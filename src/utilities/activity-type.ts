import type { Activity } from "@/payload-types";

// Every type an activity can have is a filter, so the ledger's tiles add up
// to the archive's count (a type with nothing logged shows no tile).
export const ACTIVITY_FILTER_TYPES = [
  "read",
  "watch",
  "listen",
  "play",
  "visit",
  "learn",
] as const satisfies readonly Activity["activityType"][];

export type ActivityFilterType = (typeof ACTIVITY_FILTER_TYPES)[number];

const ACTIVITY_TYPE_LABELS: Record<Activity["activityType"], string> = {
  read: "Read",
  watch: "Watched",
  listen: "Heard",
  play: "Played",
  visit: "Visited",
  learn: "Learned",
};

const ACTIVITY_TYPE_IN_PROGRESS_LABELS: Record<
  Activity["activityType"],
  string
> = {
  read: "Reading",
  watch: "Watching",
  listen: "Listening",
  play: "Playing",
  visit: "Visiting",
  learn: "Learning",
};

const ACTIVITY_TYPE_REVISIT_LABELS: Record<Activity["activityType"], string> = {
  read: "Reread",
  watch: "Rewatched",
  listen: "Reheard",
  play: "Replayed",
  visit: "Revisited",
  learn: "Reviewed",
};

export const ACTIVITY_FILTER_SHORT_LABELS: Record<ActivityFilterType, string> =
  {
    read: "Read",
    watch: "Watch",
    listen: "Listen",
    play: "Play",
    visit: "Visit",
    learn: "Learn",
  };

export const ACTIVITY_FILTER_ARCHIVE_LABELS: Record<
  ActivityFilterType,
  string
> = {
  read: "Reading",
  watch: "Watching",
  listen: "Listening",
  play: "Playing",
  visit: "Visiting",
  learn: "Learning",
};

const ACTIVITY_FILTER_TYPE_SET = new Set<string>(ACTIVITY_FILTER_TYPES);

export function isActivityFilterType(
  value: string
): value is ActivityFilterType {
  return ACTIVITY_FILTER_TYPE_SET.has(value);
}

export function getActivityTypeLabel(
  activityType: string,
  options?: {
    abandoned?: boolean | null;
    finishedAt?: string | null;
    revisit?: boolean;
  }
) {
  if (options?.abandoned) {
    return "Set aside";
  }
  const key = activityType as Activity["activityType"];
  if (options !== undefined && "finishedAt" in options && !options.finishedAt) {
    return ACTIVITY_TYPE_IN_PROGRESS_LABELS[key] ?? activityType;
  }
  if (options?.revisit) {
    return ACTIVITY_TYPE_REVISIT_LABELS[key] ?? activityType;
  }
  return ACTIVITY_TYPE_LABELS[key] ?? activityType;
}
