import { Calendar, PenTool } from "lucide-react";
import { ViewTransition } from "react";
import { AppLink } from "@/components/app-link";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { IntentLink } from "@/components/intent-link";
import { Media } from "@/components/Media";
import { CARD_COVER_IMAGE_SIZE } from "@/components/Media/image-sizes";
import { MediaFallback } from "@/components/Media/media-fallback";
import { ActivitySeal, CornerKnots } from "@/components/ornaments";
import type { Activity } from "@/payload-types";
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
  getActivityReferenceIcon,
  getActivityReferenceImage,
  getActivityTypeIcon,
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

function getUniqueParticipants(activity: Activity): ParticipantLinkData[] {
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
  const { dateLabel, dateValue } = getActivityDateMeta(activity);
  const activityTypeLabel = getActivityTypeLabel(activityType, {
    finishedAt: activity.finishedAt,
  });
  const ActivityIcon = getActivityTypeIcon(activityType);
  const participants = getUniqueParticipants(activity);

  const iconClassName = "tone-heading ui-group-hover-dim h-5 w-5";

  return (
    <GridCard as="article" className={className}>
      {referenceImage ? (
        <GridCardSection
          className="col-start-1 col-end-3 row-start-1 row-end-4"
          flush={true}
        >
          {/* Pointer shortcut only: the title link is the card's one tab stop. */}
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
                credit={true}
                imgClassName="h-full w-full object-cover"
                pictureClassName="h-full w-full"
                resource={referenceImage}
                size={CARD_COVER_IMAGE_SIZE}
                {...(loading ? { loading } : {})}
                {...(priority ? { priority } : {})}
              />
            </ViewTransition>
          </IntentLink>
        </GridCardSection>
      ) : (
        <GridCardSection
          className="col-start-1 col-end-3 row-start-1 row-end-4"
          flush={true}
        >
          <MediaFallback
            icon={getActivityReferenceIcon(referenceObj?.type ?? "other")}
            label={activityTypeLabel}
          />
        </GridCardSection>
      )}

      <GridCardSection className="surface-title-stage col-start-3 col-end-4 row-start-1 row-end-2 flex h-full flex-col justify-center">
        <CornerKnots className="ornament-corner--rest" variant="ticks" />
        <IntentLink
          aria-label={`${activityTypeLabel} ${referenceTitle}`}
          className="ui-focus-ring group block"
          href={activityHref}
          transitionTypes={[transitionTypes.drillIn]}
        >
          <ViewTransition
            name={
              morph ? getReferenceTitleTransitionName(referenceSlug) : undefined
            }
            {...frontendViewTransitionClasses.sharedTitle}
          >
            <h2 className="card-title tone-heading ui-group-hover-dim text-center text-sm font-bold">
              {referenceTitle}
            </h2>
          </ViewTransition>
        </IntentLink>
      </GridCardSection>

      <GridCardSection className="surface-rail-panel card-rail-stack card-meta-stack col-start-3 col-end-4 row-start-2 row-end-3">
        {participants.map((participant) => (
          <AppLink
            aria-label={`View ${participant.name}'s profile`}
            className={"ui-meta-link ui-focus-ring ui-interactive"}
            href={lyovsonRoute(participant.username)}
            key={participant.id}
            prefetch={false}
          >
            <PenTool aria-hidden="true" className="h-5 w-5" />
            <span className="text-xs font-medium">
              {participant.name?.replace(" Lyovson", "")}
            </span>
          </AppLink>
        ))}

        <div className="tone-muted flex items-center gap-2 text-xs">
          <Calendar aria-hidden="true" className="h-5 w-5" />
          {dateLabel ? (
            <time dateTime={dateValue ?? undefined}>{dateLabel}</time>
          ) : null}
        </div>
      </GridCardSection>

      <GridCardSection
        className="activity-seal-panel col-start-3 col-end-4 row-start-3 row-end-4 flex h-full flex-col items-center justify-center p-2"
        data-activity-type={activityType}
      >
        <div className="ornament-lattice" />
        <CornerKnots className="ornament-corner--subtle" variant="ticks" />
        <IntentLink
          aria-hidden="true"
          className="group flex h-full w-full flex-col items-center justify-center"
          href={activityHref}
          tabIndex={-1}
          transitionTypes={[transitionTypes.drillIn]}
        >
          <ActivitySeal
            activityType={activityType}
            icon={
              <ActivityIcon
                aria-hidden="true"
                className={iconClassName}
                data-activity-type={activityType}
              />
            }
            label={activityTypeLabel}
          />
        </IntentLink>
      </GridCardSection>
    </GridCard>
  );
};
