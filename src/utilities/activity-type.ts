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
  listen: "Listened to",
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
  options?: { finishedAt?: string | null }
) {
  const labels =
    options !== undefined && !options.finishedAt
      ? ACTIVITY_TYPE_IN_PROGRESS_LABELS
      : ACTIVITY_TYPE_LABELS;
  return labels[activityType as Activity["activityType"]] ?? activityType;
}
