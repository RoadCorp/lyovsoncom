import { Fragment } from "react";
import { AppLink } from "@/components/app-link";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { EternityKnot, Lozenge } from "@/components/ornaments";
import RichText from "@/components/RichText";
import { cn } from "@/lib/utils";
import type { Activity } from "@/payload-types";
import { formatMonthYear } from "@/utilities/date";
import { extractLexicalText } from "@/utilities/extract-lexical-text";
import { getLyovsonFirstName } from "@/utilities/lyovson-person";
import { activityAnchor, lyovsonRoute } from "@/utilities/routes";
import { getUniqueParticipants } from "./grid-card-activity-full";
import {
  getActivityDateMeta,
  getActivityReference,
  getActivityTypeLabel,
} from "./shared";

/**
 * A note past this length (about four lines of the card) is a report to
 * read, set from the left in place of the finish day; a shorter one is a
 * fact about the day ("With Lili.") and sits beneath it.
 */
const REMARK_MAX_CHARS = 150;

const FORMAT_LABELS: Record<NonNullable<Activity["format"]>, string> = {
  audiobook: "Audiobook",
  ebook: "Ebook",
  fullCast: "Full-cast audio",
  print: "Print",
};

function getFinishDateParts(activity: Activity) {
  if (!activity.finishedAt) {
    return null;
  }
  const date = new Date(activity.finishedAt);
  return {
    day: date.getUTCDate(),
    monthYear: formatMonthYear(date),
    iso: activity.finishedAt,
  };
}

/** "Rafa and Jess", each name a link to the person. */
function EntryByline({ activity }: { activity: Activity }) {
  const people = getUniqueParticipants(activity);
  if (people.length === 0) {
    return null;
  }

  return (
    <p className="entry-byline tone-muted text-xs">
      {people.map((person, index) => (
        <Fragment key={person.id}>
          {index > 0 ? " and " : null}
          <AppLink
            aria-label={`View ${person.name || person.username}'s profile`}
            className="card-byline-link font-medium"
            href={lyovsonRoute(person.username)}
            prefetch={false}
          >
            {getLyovsonFirstName(person.name) || person.username}
          </AppLink>
        </Fragment>
      ))}
    </p>
  );
}

/** The day it was finished, else word that it is under way or set aside. */
function EntryStatus({
  activity,
  finish,
}: {
  activity: Activity;
  finish: ReturnType<typeof getFinishDateParts>;
}) {
  if (finish) {
    return (
      <p className="register-entry-date">
        <span className="sr-only">Finished </span>
        <time dateTime={finish.iso}>
          <span className="tone-heading type-display tabular-nums">
            {finish.day}
          </span>
          <Lozenge className="ornament-gilt mx-auto block" size={6} />
          <span className="tone-muted type-eyebrow">{finish.monthYear}</span>
        </time>
      </p>
    );
  }
  return (
    <p className="register-entry-pending">
      {activity.abandoned ? "Set aside" : "Still under way"}
    </p>
  );
}

/**
 * One activity on its reference hub, set as an entry in a register: what
 * was done and when on the label line, the day it was finished with any
 * short note (or a long note, to read) at the centre, and who did it
 * beneath. Notes record facts, so they take the reading size; the display
 * voice is the review's. Old activity URLs redirect to its anchor.
 */
export function GridCardActivityEntry({
  activity,
  className,
  referenceTitle,
  revisit = false,
}: {
  activity: Activity;
  className?: string;
  referenceTitle?: string;
  revisit?: boolean;
}) {
  const activityLabel = getActivityTypeLabel(activity.activityType, {
    abandoned: activity.abandoned,
    finishedAt: activity.finishedAt,
    revisit,
  });
  const format = activity.format ? FORMAT_LABELS[activity.format] : null;
  const context = activity.context?.trim() || null;
  const finishDateParts = getFinishDateParts(activity);
  const { dateLabel, dateValue } = getActivityDateMeta(activity);
  const workTitle = referenceTitle ?? getActivityReference(activity)?.title;
  const noteLength = extractLexicalText(activity.notes).trim().length;
  const isReport = noteLength > REMARK_MAX_CHARS;
  // A cleared editor leaves an empty paragraph; a picture, a video or a
  // quote is a note without any text of its own.
  const hasNote =
    noteLength > 0 ||
    activity.notes?.root.children.some(({ type }) => type !== "paragraph");
  // The finish day is the entry's centre unless a report takes its place;
  // the label line doesn't repeat it.
  const datedInBody = !isReport && finishDateParts !== null;
  const emptyDateStatus = activity.abandoned ? "Set aside" : "In progress";
  const entryLabel = dateLabel
    ? `${activityLabel}, ${dateLabel}`
    : activityLabel;

  return (
    <GridCard
      aria-label={workTitle ? `${workTitle}: ${entryLabel}` : entryLabel}
      as="article"
      // Content height on a phone, so a short note doesn't float in an
      // empty square; the grid's square from g2.
      className={cn(
        "g2:min-h-(--grid-card-1x1) target:ring-ring min-h-72 scroll-mt-24 target:ring-2",
        className
      )}
      id={activityAnchor(activity)}
      variant="content"
    >
      <GridCardSection className="register-entry h-full">
        <p className="card-caption-label type-eyebrow">
          <span className="card-caption-eyebrow">
            <span data-activity-type={activity.activityType}>
              {activityLabel}
            </span>
            {format ? <span className="tone-muted"> · {format}</span> : null}
            {context ? <span className="tone-muted"> · {context}</span> : null}
          </span>
          {datedInBody ? null : (
            <span className="tone-muted shrink-0">
              {dateLabel ? (
                <time dateTime={dateValue ?? undefined}>{dateLabel}</time>
              ) : (
                emptyDateStatus
              )}
            </span>
          )}
        </p>

        <div className="register-entry-body">
          <EternityKnot className="ornament-gilt" />
          {workTitle ? (
            <h2 className="register-entry-title">{workTitle}</h2>
          ) : null}
          {isReport ? null : (
            <EntryStatus activity={activity} finish={finishDateParts} />
          )}
          {activity.notes && hasNote ? (
            <div
              className={cn(
                "register-entry-notes",
                isReport && "register-entry-notes--report"
              )}
            >
              <RichText
                content={activity.notes}
                enableGutter={false}
                enableProse={true}
              />
            </div>
          ) : null}
        </div>

        <EntryByline activity={activity} />
      </GridCardSection>
    </GridCard>
  );
}
