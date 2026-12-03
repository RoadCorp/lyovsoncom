import { ViewTransition } from "react";
import {
  referenceMediaSubject,
  showsLogo,
} from "@/collections/References/fields/type";
import { GridCard } from "@/components/grid/card";
import { ClampWords } from "@/components/grid/card/caption";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_SLOTS } from "@/components/grid/layout";
import { IntentLink } from "@/components/intent-link";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { CARD_THUMBNAIL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import { Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import type { Activity } from "@/payload-types";
import { ACTIVITY_PREVIEW_LIMIT } from "@/utilities/activity-preview";
import { getReferenceTone } from "@/utilities/reference-taxonomy";
import { activityRoute, transitionTypes } from "@/utilities/routes";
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

// Home's activities rail sits beneath the posts' lead spread; pagination flows
// naturally as the final card at the end of the feed across every breakpoint.
export const HOME_ACTIVITIES_PREVIEW_RAIL_CLASS_NAME =
  GRID_SLOTS.activitiesRailBelowLead;
export const LYOVSON_ACTIVITIES_PREVIEW_RAIL_CLASS_NAME =
  GRID_SLOTS.activitiesPreviewRail;

function getRenderableActivities(activities: Activity[]) {
  // Transition names must be unique on a page, so only a reference's first
  // row in the rail morphs into its hub.
  const seenReferences = new Set<string>();

  return activities
    .flatMap((activity) => {
      const href = activityRoute(activity);
      const referenceSlug = getActivityReference(activity)?.slug;

      if (!(href && referenceSlug)) {
        return [];
      }

      const morphs = !seenReferences.has(referenceSlug);
      seenReferences.add(referenceSlug);
      return [{ activity, href, morphs, referenceSlug }] as const;
    })
    .slice(0, ACTIVITY_PREVIEW_LIMIT);
}

export function GridCardActivitiesPreview({
  activities,
  className,
}: {
  activities: Activity[];
  className?: string;
}) {
  const renderableActivities = getRenderableActivities(activities);

  if (renderableActivities.length === 0) {
    return null;
  }

  return (
    <ViewTransition
      name="activity-preview-rail"
      {...frontendViewTransitionClasses.anchor}
    >
      <GridCard
        className={cn("grid-card--activities-rail", className)}
        frameLabel="Activities"
      >
        {renderableActivities.map(
          ({ activity, href, morphs, referenceSlug }) => {
            const reference = getActivityReference(activity);
            const referenceImage = getActivityReferenceImage(reference);
            const referenceTitle =
              reference?.title ?? UNKNOWN_ACTIVITY_REFERENCE_TITLE;
            const referenceType = reference?.type ?? "other";
            const referenceTone = getReferenceTone(referenceType);
            const { dateLabel, dateValue } = getActivityDateMeta(activity);
            const activityTypeLabel = getActivityTypeLabel(
              activity.activityType,
              { abandoned: activity.abandoned, finishedAt: activity.finishedAt }
            );
            const ActivityIcon = getActivityTypeIcon(
              activity.activityType,
              referenceType
            );
            const ReferenceIcon = getActivityReferenceIcon(referenceType);

            return (
              <IntentLink
                className="group ui-interactive col-start-1 col-end-4"
                href={href}
                key={activity.id}
                transitionTypes={[transitionTypes.drillIn]}
              >
                <GridCardSection
                  className="surface-row grid h-full grid-cols-3 grid-rows-1 gap-2"
                  flush={true}
                >
                  {referenceImage ? (
                    <ViewTransition
                      name={
                        morphs
                          ? getReferenceMediaTransitionName(referenceSlug)
                          : undefined
                      }
                      {...frontendViewTransitionClasses.sharedMedia}
                    >
                      <Media
                        className="media-frame flex h-full items-center justify-center"
                        frame={MEDIA_FRAMES.thumbnail}
                        logo={showsLogo(referenceType)}
                        resource={referenceImage}
                        size={CARD_THUMBNAIL_IMAGE_SIZE}
                        subject={referenceMediaSubject(referenceType)}
                      />
                    </ViewTransition>
                  ) : (
                    <div className="relative isolate col-start-1 col-end-2 row-start-1 row-end-2 flex h-full items-center justify-center overflow-hidden">
                      <ReferenceIcon
                        aria-hidden="true"
                        className="tone-heading h-8 w-8"
                      />
                    </div>
                  )}

                  <div className="@container col-start-2 col-end-4 row-start-1 row-end-2 flex h-full min-w-0 flex-col justify-center gap-1 pe-3">
                    <ViewTransition
                      name={
                        morphs
                          ? getReferenceTitleTransitionName(referenceSlug)
                          : undefined
                      }
                      {...frontendViewTransitionClasses.sharedTitle}
                    >
                      <h2 className="ui-drawn-title tone-heading line-clamp-2 font-medium">
                        <ClampWords text={referenceTitle} />
                      </h2>
                    </ViewTransition>
                    <div className="tone-muted flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                      <ActivityIcon
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0"
                        data-activity-type={activity.activityType}
                        data-reference-tone={referenceTone}
                      />
                      <span
                        className="type-eyebrow shrink-0 font-bold"
                        data-activity-type={activity.activityType}
                        data-reference-tone={referenceTone}
                      >
                        {activityTypeLabel}
                      </span>
                      {dateLabel ? (
                        <>
                          {/* The date keeps its line whole; in a narrow row it
                              drops beneath the type, without a stranded lozenge. */}
                          <Lozenge className="@max-[14.5rem]:hidden" size={6} />
                          <time
                            className="type-eyebrow whitespace-nowrap"
                            dateTime={dateValue ?? undefined}
                          >
                            {dateLabel}
                          </time>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className="activity-spine"
                    data-activity-type={activity.activityType}
                    data-reference-tone={referenceTone}
                  />
                </GridCardSection>
              </IntentLink>
            );
          }
        )}
      </GridCard>
    </ViewTransition>
  );
}
