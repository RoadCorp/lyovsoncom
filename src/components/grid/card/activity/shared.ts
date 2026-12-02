import type { LucideIcon } from "lucide-react";
import {
  AppWindow,
  Book,
  Building2,
  Film,
  Gamepad2,
  GraduationCap,
  Link as LinkIcon,
  MapPin,
  Mic,
  Music,
  Trophy,
  User,
} from "lucide-react";
import type { Activity, Reference } from "@/payload-types";
import { getActivityTypeLabel as getSharedActivityTypeLabel } from "@/utilities/activity-type";
import { formatShortDate } from "@/utilities/date";
import { getActivityDateValue } from "@/utilities/routes";

export const UNKNOWN_ACTIVITY_REFERENCE_TITLE = "Unknown";

const referenceTypeIcons: Partial<Record<Reference["type"], LucideIcon>> = {
  book: Book,
  movie: Film,
  tvShow: Film,
  videoGame: Gamepad2,
  music: Music,
  podcast: Mic,
  series: Book,
  person: User,
  organization: Building2,
  course: GraduationCap,
  software: AppWindow,
  match: Trophy,
};

const activityTypeIcons: Record<Activity["activityType"], LucideIcon> = {
  read: Book,
  watch: Film,
  listen: Music,
  play: Gamepad2,
  visit: MapPin,
  learn: GraduationCap,
};

export function getActivityReference(activity: Activity): Reference | null {
  return typeof activity.reference === "object" ? activity.reference : null;
}

export function getActivityReferenceImage(reference: Reference | null) {
  return reference?.image && typeof reference.image === "object"
    ? reference.image
    : null;
}

export function getActivityReferenceIcon(type: Reference["type"]): LucideIcon {
  return referenceTypeIcons[type] ?? LinkIcon;
}

export function getActivityTypeIcon(
  activityType: Activity["activityType"],
  referenceType?: Reference["type"]
): LucideIcon {
  if (referenceType === "match") {
    return Trophy;
  }
  return activityTypeIcons[activityType] ?? LinkIcon;
}

export function getActivityTypeLabel(
  activityType: Activity["activityType"],
  options?: { finishedAt?: string | null }
) {
  return getSharedActivityTypeLabel(activityType, options);
}

export function getActivityDateMeta(activity: Activity) {
  const reference = getActivityReference(activity);
  const dateValue =
    getActivityDateValue(activity) ??
    (reference?.type === "match" ? (reference.kickoff ?? null) : null);

  return {
    dateLabel: formatShortDate(dateValue),
    dateValue,
  };
}
