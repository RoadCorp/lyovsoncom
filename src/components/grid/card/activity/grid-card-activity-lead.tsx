import type { ReactNode } from "react";
import { ViewTransition } from "react";
import {
  referenceMediaSubject,
  showsLogo,
} from "@/collections/References/fields/type";
import { CardByline } from "@/components/grid/card/caption";
import { GridCardLead, leadTitleProps } from "@/components/grid/card/lead";
import { IntentLink } from "@/components/intent-link";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { CARD_FULL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import type { Activity } from "@/payload-types";
import { getLyovsonFirstName } from "@/utilities/lyovson-person";
import {
  formatMatchMeta,
  formatMatchScore,
  formatPlaceOrEventMeta,
} from "@/utilities/match";
import { cleanReferenceDescription } from "@/utilities/reference-description";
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
import { getUniqueParticipants } from "./grid-card-activity-full";
import {
  getActivityDateMeta,
  getActivityReference,
  getActivityReferenceImage,
  getActivityTypeIcon,
  getActivityTypeLabel,
  UNKNOWN_ACTIVITY_REFERENCE_TITLE,
} from "./shared";

function getLeadEyebrowMiddle({
  activityContext,
  creator,
  matchScore,
}: {
  activityContext: string | null;
  creator?: string | null;
  matchScore: string | null;
}): ReactNode {
  if (matchScore) {
    return (
      <span
        className="tone-heading font-mono font-semibold tabular-nums"
        key="score"
      >
        {matchScore}
      </span>
    );
  }
  if (activityContext) {
    return (
      <span className="tone-muted" key="context">
        {activityContext}
      </span>
    );
  }
  if (creator) {
    return (
      <span className="tone-muted" key="creator">
        {creator}
      </span>
    );
  }
  return null;
}

/**
 * A listing's newest activity as its lead spread. The cover is mounted
 * whole on a mat, never cropped to the spread: books, films and games are
 * portrait, music square. Beside it, what was done, the work's whole title,
 * its maker and description, and who and when.
 */
export function GridCardActivityLead({
  activity,
  morph = true,
  priority,
}: {
  activity: Activity;
  morph?: boolean;
  priority?: boolean;
}) {
  const reference = getActivityReference(activity);
  const referenceSlug = reference?.slug;
  const activityHref = activityRoute(activity);
  if (!(referenceSlug && activityHref)) {
    return null;
  }

  const referenceTitle = reference?.title ?? UNKNOWN_ACTIVITY_REFERENCE_TITLE;
  const image = getActivityReferenceImage(reference);
  const { dateLabel, dateValue } = getActivityDateMeta(activity);
  const typeLabel = getActivityTypeLabel(activity.activityType, {
    abandoned: activity.abandoned,
    finishedAt: activity.finishedAt,
  });
  const referenceMeta = reference?.type
    ? getReferenceMeta(reference.type)
    : null;
  const showKind = Boolean(reference?.type && reference.type !== "other");
  const titleProps = leadTitleProps(referenceTitle);
  const TypeIcon = getActivityTypeIcon(activity.activityType, reference?.type);
  const matchScore = formatMatchScore(reference);
  const matchMeta = formatMatchMeta(reference);
  const placeOrEventMeta = formatPlaceOrEventMeta(reference);
  const activityContext = activity.context?.trim() || null;
  const rating = formatActivityRating(activity);
  const people = getUniqueParticipants(activity).map((participant) => ({
    firstName: getLyovsonFirstName(participant.name) || participant.username,
    href: lyovsonRoute(participant.username),
    id: participant.id,
    name: participant.name,
  }));
  const cleanedDescription = cleanReferenceDescription(reference?.description, {
    creator: reference?.creator,
    year: reference?.year,
  });
  const eyebrowMiddle = getLeadEyebrowMiddle({
    activityContext,
    creator: reference?.creator,
    matchScore,
  });

  return (
    <GridCardLead
      dek={cleanedDescription ?? matchMeta ?? placeOrEventMeta}
      eyebrow={[
        <span
          className="card-eyebrow"
          data-activity-type={activity.activityType}
          data-reference-tone={referenceMeta?.tone}
          key="type"
        >
          {typeLabel}
        </span>,
        showKind && referenceMeta ? (
          <span className="tone-muted" key="kind">
            {referenceMeta.label}
          </span>
        ) : null,
        eyebrowMiddle,
        rating ? (
          <span
            className="ornament-gilt font-mono font-semibold tabular-nums"
            key="rating"
          >
            {rating}
          </span>
        ) : null,
        dateValue ? (
          <time className="tone-muted" dateTime={dateValue} key="date">
            {dateLabel}
          </time>
        ) : null,
      ].filter(Boolean)}
      footer={
        <footer className="flex items-end justify-between gap-4 pt-2">
          {/* The square cards' caption byline: "by Rafa and Jess". */}
          <CardByline people={people} />
          {/* The activity's seal, its type already named in the eyebrow. */}
          <span
            aria-hidden="true"
            className="activity-seal-ring shrink-0"
            data-activity-type={activity.activityType}
            data-reference-tone={referenceMeta?.tone}
          >
            <TypeIcon className="tone-heading h-5 w-5" />
          </span>
        </footer>
      }
      media={
        image ? (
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
              <Media
                className="media-frame flex h-full items-center justify-center"
                frame={MEDIA_FRAMES.lead}
                logo={showsLogo(reference?.type ?? "")}
                resource={image}
                size={CARD_FULL_IMAGE_SIZE}
                subject={referenceMediaSubject(reference?.type)}
                {...(priority ? { priority } : {})}
              />
            </ViewTransition>
          </IntentLink>
        ) : null
      }
      title={
        <IntentLink
          className="group block"
          href={activityHref}
          transitionTypes={[transitionTypes.drillIn]}
        >
          <ViewTransition
            name={
              morph ? getReferenceTitleTransitionName(referenceSlug) : undefined
            }
            {...frontendViewTransitionClasses.sharedTitle}
          >
            <h2 className={titleProps.className} style={titleProps.style}>
              {referenceTitle}
            </h2>
          </ViewTransition>
        </IntentLink>
      }
    />
  );
}
