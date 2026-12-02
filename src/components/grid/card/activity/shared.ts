import type { LucideIcon } from "lucide-react";
import {
  AppWindow,
  Book,
  Building2,
  FileText,
  Film,
  Gamepad2,
  GraduationCap,
  Headphones,
  Library,
  Link as LinkIcon,
  MapPin,
  Mic,
  Music,
  Ticket,
  Trophy,
  Tv,
  User,
  Video,
} from "lucide-react";
import type { Activity, Reference } from "@/payload-types";
import { getActivityTypeLabel as getSharedActivityTypeLabel } from "@/utilities/activity-type";
import { formatShortDate } from "@/utilities/date";
import { getActivityDateValue } from "@/utilities/routes";

export const UNKNOWN_ACTIVITY_REFERENCE_TITLE = "Unknown";

const referenceTypeIcons: Partial<Record<Reference["type"], LucideIcon>> = {
  book: Book,
  movie: Film,
  tvShow: Tv,
  videoGame: Gamepad2,
  music: Music,
  podcast: Mic,
  series: Library,
  person: User,
  organization: Building2,
  course: GraduationCap,
  software: AppWindow,
  match: Trophy,
  place: MapPin,
  event: Ticket,
  article: FileText,
  video: Video,
};

const activityTypeIcons: Record<Activity["activityType"], LucideIcon> = {
  read: Book,
  watch: Film,
  listen: Music,
  play: Gamepad2,
  visit: MapPin,
  learn: GraduationCap,
};

const ACTIVITY_REFERENCE_ICON_OVERRIDES: Partial<
  Record<
    Activity["activityType"],
    Partial<Record<Reference["type"], LucideIcon>>
  >
> = {
  listen: {
    book: Headphones,
    podcast: Mic,
  },
  read: {
    article: FileText,
  },
  visit: {
    event: Ticket,
  },
  watch: {
    match: Trophy,
    tvShow: Tv,
    video: Video,
  },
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
  if (referenceType) {
    const override =
      ACTIVITY_REFERENCE_ICON_OVERRIDES[activityType]?.[referenceType];
    if (override) {
      return override;
    }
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
