import { ViewTransition } from "react";
import {
  referenceMediaSubject,
  showsLogo,
} from "@/collections/References/fields/type";
import {
  CardByline,
  CardInitialPlate,
  ClampWords,
  GridCardCaptioned,
} from "@/components/grid/card/caption";
import { IntentLink } from "@/components/intent-link";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { CARD_FULL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import type { Activity, Reference } from "@/payload-types";
import { formatShortDate } from "@/utilities/date";
import { getLyovsonFirstName } from "@/utilities/lyovson-person";
import { formatMatchSummary, formatPlaceOrEventMeta } from "@/utilities/match";
import {
  formatActivityRating,
  getReferenceMeta,
} from "@/utilities/reference-taxonomy";
import {
  activityRoute,
  lyovsonRoute,
  transitionTypes,
} from "@/utilities/routes";
import {
  frontendViewTransitionClasses,
  getReferenceMediaTransitionName,
  getReferenceTitleTransitionName,
} from "@/utilities/view-transitions";
import {
  getActivityDateMeta,
  getActivityReference,
  getActivityReferenceImage,
  getActivityTypeLabel,
  UNKNOWN_ACTIVITY_REFERENCE_TITLE,
} from "./shared";

export interface GridCardActivityProps {
  activity: Activity;
  className?: string;
  loading?: "lazy" | "eager";
  /** False when another card on the page already morphs into this hub. */
  morph?: boolean;
  priority?: boolean;
}

interface ParticipantLinkData {
  id: number | string;
  name: string | null | undefined;
  username: string;
}

export function getUniqueParticipants(
  activity: Pick<Activity, "participants">
): ParticipantLinkData[] {
  if (
    !(Array.isArray(activity.participants) && activity.participants.length > 0)
  ) {
    return [];
  }

  const uniqueParticipants = new Map<number | string, ParticipantLinkData>();

  for (const participant of activity.participants) {
    if (
      !(
        typeof participant === "object" &&
        participant !== null &&
        (typeof participant.id === "number" ||
          typeof participant.id === "string") &&
        typeof participant.username === "string" &&
        participant.username.trim().length > 0
      )
    ) {
      continue;
    }

    if (!uniqueParticipants.has(participant.id)) {
      uniqueParticipants.set(participant.id, {
        id: participant.id,
        name: participant.name,
        username: participant.username,
      });
    }
  }

  return [...uniqueParticipants.values()];
}

/**
 * The card's one line under the title: what the first participant wrote
 * about it, else match/place/event metadata, else the activity context and
 * work's maker and year ("Season 3 · 2026" or "Bill Bryson · 2003").
 */
function getActivityDek(
  activity: Pick<Activity, "context" | "participants" | "reviews">,
  reference: Reference | null
): string | null {
  const [first] = getUniqueParticipants(activity);
  const note = first
    ? activity.reviews
        ?.find((review) => {
          const author =
            typeof review.lyovson === "object"
              ? review.lyovson?.id
              : review.lyovson;
          return author === first.id && review.note?.trim();
        })
        ?.note?.trim()
    : null;
  if (note) {
    return note;
  }
  const matchSummary = formatMatchSummary(reference);
  if (matchSummary) {
    return matchSummary;
  }
  const placeOrEvent = formatPlaceOrEventMeta(reference);
  if (placeOrEvent) {
    return placeOrEvent;
  }
  const made = [
    activity.context?.trim(),
    reference?.creator?.trim(),
    reference?.year,
  ]
    .filter(Boolean)
    .join(" · ");
  return made || null;
}

function ActivityWhenMeta({
  dateValue,
  rating,
}: {
  dateValue: string | null;
  rating: string | null;
}) {
  if (!(rating || dateValue)) {
    return null;
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      {rating ? (
        <span className="ornament-gilt font-mono font-semibold tabular-nums">
          {rating}
        </span>
      ) : null}
      {rating && dateValue ? <span aria-hidden="true">·</span> : null}
      {dateValue ? (
        <time dateTime={dateValue}>{formatShortDate(dateValue)}</time>
      ) : null}
    </span>
  );
}

function ActivityEyebrow({
  activityType,
  activityTypeLabel,
  referenceType,
}: {
  activityType: Activity["activityType"];
  activityTypeLabel: string;
  referenceType?: Reference["type"];
}) {
  const referenceMeta = referenceType ? getReferenceMeta(referenceType) : null;
  const showKind = Boolean(referenceType && referenceType !== "other");
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="card-eyebrow"
        data-activity-type={activityType}
        data-reference-tone={referenceMeta?.tone}
      >
        {activityTypeLabel}
      </span>
      {showKind && referenceMeta ? (
        <>
          <span aria-hidden="true" className="tone-muted">
            ·
          </span>
          <span className="tone-muted">{referenceMeta.label}</span>
        </>
      ) : null}
    </span>
  );
}

export const GridCardActivityFull = ({
  activity,
  className,
  loading,
  morph = true,
  priority,
}: GridCardActivityProps) => {
  const { activityType } = activity;
  const referenceObj = getActivityReference(activity);
  const referenceSlug = referenceObj?.slug;
  const activityHref = activityRoute(activity);
  if (!(referenceSlug && activityHref)) {
    return null;
  }

  const referenceTitle =
    referenceObj?.title ?? UNKNOWN_ACTIVITY_REFERENCE_TITLE;
  const referenceImage = getActivityReferenceImage(referenceObj);
  const { dateValue } = getActivityDateMeta(activity);
  const activityTypeLabel = getActivityTypeLabel(activityType, {
    abandoned: activity.abandoned,
    finishedAt: activity.finishedAt,
  });
  const rating = formatActivityRating(activity);
  const people = getUniqueParticipants(activity).map((participant) => ({
    firstName: getLyovsonFirstName(participant.name) || participant.username,
    href: lyovsonRoute(participant.username),
    id: participant.id,
    name: participant.name,
  }));

  return (
    <GridCardCaptioned
      byline={<CardByline byAuthors={false} people={people} />}
      className={className}
      dek={getActivityDek(activity, referenceObj)}
      eyebrow={
        <ActivityEyebrow
          activityType={activityType}
          activityTypeLabel={activityTypeLabel}
          referenceType={referenceObj?.type}
        />
      }
      media={
        referenceImage ? (
          // Pointer shortcut only: the title link is the card's one tab stop.
          <IntentLink
            aria-hidden="true"
            className="group block h-full overflow-hidden rounded-lg"
            href={activityHref}
            tabIndex={-1}
            transitionTypes={[transitionTypes.drillIn]}
          >
            <ViewTransition
              name={
                morph
                  ? getReferenceMediaTransitionName(referenceSlug)
                  : undefined
              }
              {...frontendViewTransitionClasses.sharedMedia}
            >
              {/* Covers are portrait, square or wide: the fit rule shows a
                  cover whole on its mat, as on the lead and the hero. */}
              <Media
                className="media-frame flex h-full items-center justify-center"
                frame={MEDIA_FRAMES.caption}
                logo={showsLogo(referenceObj?.type ?? "")}
                resource={referenceImage}
                size={CARD_FULL_IMAGE_SIZE}
                subject={referenceMediaSubject(referenceObj?.type)}
                {...(loading ? { loading } : {})}
                {...(priority ? { priority } : {})}
              />
            </ViewTransition>
          </IntentLink>
        ) : (
          <CardInitialPlate title={referenceTitle} />
        )
      }
      title={
        <IntentLink
          className="card-caption-title group"
          href={activityHref}
          transitionTypes={[transitionTypes.drillIn]}
        >
          <ViewTransition
            name={
              morph ? getReferenceTitleTransitionName(referenceSlug) : undefined
            }
            {...frontendViewTransitionClasses.sharedTitle}
          >
            <h2 className="card-title ui-drawn-title tone-heading text-lg">
              <ClampWords text={referenceTitle} />
            </h2>
          </ViewTransition>
        </IntentLink>
      }
      when={<ActivityWhenMeta dateValue={dateValue} rating={rating} />}
    />
  );
};
