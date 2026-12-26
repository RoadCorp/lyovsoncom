import { REFERENCE_TYPE_LABELS } from "@/collections/References/fields/type";
import { GridCard } from "@/components/grid/card";
import { getActivityReferenceIcon } from "@/components/grid/card/activity/shared";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_CARD_ROWS } from "@/components/grid/layout";
import { IntentLink } from "@/components/intent-link";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { CARD_THUMBNAIL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import {
  hasReferencePicture,
  ReferencePicture,
} from "@/components/Media/reference-picture";
import { cn } from "@/lib/utils";
import type { Reference } from "@/payload-types";
import { formatMatchCaption, formatPlaceOrEventMeta } from "@/utilities/match";
import { getReferenceTone } from "@/utilities/reference-taxonomy";
import { referenceRoute, transitionTypes } from "@/utilities/routes";

export interface GridCardReferencesProps {
  className?: string;
  /** The frame's legend; "References" by default. */
  label?: string;
  /** A line per reference id, such as a part's place or a member's role. */
  notes?: Record<number, string | undefined>;
  references: Array<number | Reference>;
}

export const MAX_VISIBLE_REFERENCES = 3;

export const GridCardReferences = ({
  references,
  className,
  label = "References",
  notes,
}: GridCardReferencesProps) => {
  if (!references || references.length === 0) {
    return null;
  }

  const validReferences = references.filter(
    (ref): ref is Reference =>
      typeof ref === "object" && ref !== null && "title" in ref
  );
  const visibleReferences = validReferences.slice(0, MAX_VISIBLE_REFERENCES);

  if (visibleReferences.length === 0) {
    return null;
  }

  return (
    <GridCard
      className={cn("reference-rows-card", className)}
      frameLabel={label}
      rows={visibleReferences.length}
    >
      {visibleReferences.map((reference, index) => {
        const IconComponent = getActivityReferenceIcon(reference.type);
        const typeLabel = REFERENCE_TYPE_LABELS[reference.type] ?? "Reference";
        const referenceTone = getReferenceTone(reference.type);
        const matchCaption = formatMatchCaption(reference);
        const byline =
          matchCaption ??
          formatPlaceOrEventMeta(reference) ??
          [reference.creator, reference.year].filter(Boolean).join(", ");
        const rowClass = GRID_CARD_ROWS[index];

        // What the reference is here: the page's own note on it (a part's
        // place, a member's role), else its summary. The picture's credit
        // stays with the picture, on the reference's page. A match's summary
        // opens with its caption, so the caption alone stands for both.
        const summary =
          notes?.[reference.id] ??
          (matchCaption ? null : reference.description);

        const content = (
          <GridCardSection
            className="surface-row grid h-full grid-cols-3 grid-rows-1 gap-2"
            flush={true}
          >
            {hasReferencePicture(reference) ? (
              <ReferencePicture
                frame={MEDIA_FRAMES.thumbnail}
                reference={reference}
                size={CARD_THUMBNAIL_IMAGE_SIZE}
              />
            ) : (
              <div className="relative isolate col-start-1 col-end-2 row-start-1 row-end-2 flex h-full items-center justify-center overflow-hidden">
                <IconComponent
                  aria-hidden="true"
                  className="tone-muted h-8 w-8"
                />
              </div>
            )}

            <div className="col-start-2 col-end-4 row-start-1 row-end-2 flex min-w-0 flex-col justify-center gap-1 py-2 pr-4">
              <h2 className="ui-drawn-title tone-heading line-clamp-2 text-base/tight font-medium">
                {reference.title}
              </h2>
              {byline ? (
                <p
                  className={cn(
                    "tone-muted text-xs",
                    summary ? "line-clamp-1" : "line-clamp-2"
                  )}
                >
                  {byline}
                </p>
              ) : null}
              {summary ? (
                <p className="reference-row-summary tone-muted line-clamp-1 text-xs">
                  {summary}
                </p>
              ) : null}
              <div className="flex items-center gap-2">
                <span className="rubric-tag inline-flex items-center gap-1">
                  <IconComponent
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0"
                    data-reference-tone={referenceTone}
                  />
                  <span>{typeLabel}</span>
                </span>
              </div>
            </div>
            <span
              aria-hidden="true"
              className="activity-spine"
              data-reference-tone={referenceTone}
            />
          </GridCardSection>
        );

        // Each reference has a hub page; its external link lives there.
        return (
          <IntentLink
            className={cn(
              "group ui-interactive col-start-1 col-end-4",
              rowClass
            )}
            href={referenceRoute(reference.slug)}
            key={reference.id}
            transitionTypes={[transitionTypes.drillIn]}
          >
            {content}
          </IntentLink>
        );
      })}
    </GridCard>
  );
};
