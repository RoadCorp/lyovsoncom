import { Calendar, PenTool } from "lucide-react";
import { ViewTransition } from "react";
import { AppLink } from "@/components/app-link";
import { CardDate } from "@/components/card-date";
import { GridCardLead, leadTitleProps } from "@/components/grid/card/lead";
import { IntentLink } from "@/components/intent-link";
import { Media } from "@/components/Media";
import { CARD_FULL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import type { Activity } from "@/payload-types";
import { getLyovsonFirstName } from "@/utilities/lyovson-person";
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
  const { dateValue } = getActivityDateMeta(activity);
  const typeLabel = getActivityTypeLabel(activity.activityType, {
    finishedAt: activity.finishedAt,
  });
  const titleProps = leadTitleProps(referenceTitle);
  const TypeIcon = getActivityTypeIcon(activity.activityType);

  return (
    <GridCardLead
      dek={reference?.description}
      eyebrow={[
        <span
          className="card-eyebrow"
          data-activity-type={activity.activityType}
          key="type"
        >
          {typeLabel}
        </span>,
        reference?.creator ? (
          <span className="tone-muted" key="creator">
            {reference.creator}
          </span>
        ) : null,
      ].filter(Boolean)}
      footer={
        <footer className="flex items-end justify-between gap-4 pt-2">
          <div className="tone-muted flex flex-wrap items-center gap-x-4 gap-y-2">
            {getUniqueParticipants(activity).map((participant) => (
              <AppLink
                aria-label={`View ${participant.name}'s profile`}
                className="ui-meta-link"
                href={lyovsonRoute(participant.username)}
                key={participant.id}
                prefetch={false}
              >
                <PenTool aria-hidden="true" className="h-4 w-4" />
                <span className="text-xs font-medium">
                  {getLyovsonFirstName(participant.name)}
                </span>
              </AppLink>
            ))}
            <span className="flex items-center gap-2 text-xs">
              <Calendar aria-hidden="true" className="h-4 w-4" />
              <CardDate dateTime={dateValue} value={dateValue} />
            </span>
          </div>
          {/* The activity's seal, its type already named in the eyebrow. */}
          <span
            aria-hidden="true"
            className="activity-seal-ring shrink-0"
            data-activity-type={activity.activityType}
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
                className="media-frame media-frame--mounted flex h-full items-center justify-center"
                credit={true}
                imgClassName="h-auto max-h-full w-auto max-w-full object-contain"
                pictureClassName="flex h-full w-full items-center justify-center"
                resource={image}
                size={CARD_FULL_IMAGE_SIZE}
                {...(priority ? { priority } : {})}
              />
            </ViewTransition>
          </IntentLink>
        ) : null
      }
      title={
        <IntentLink
          aria-label={`${typeLabel} ${referenceTitle}`}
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
