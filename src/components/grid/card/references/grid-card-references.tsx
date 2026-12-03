import {
  REFERENCE_TYPE_LABELS,
  referenceMediaSubject,
  showsLogo,
} from "@/collections/References/fields/type";
import { GridCard } from "@/components/grid/card";
import { getActivityReferenceIcon } from "@/components/grid/card/activity/shared";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_CARD_ROWS } from "@/components/grid/layout";
import { IntentLink } from "@/components/intent-link";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { CARD_THUMBNAIL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import { cn } from "@/lib/utils";
import type { Reference } from "@/payload-types";
import { formatMatchSummary, formatPlaceOrEventMeta } from "@/utilities/match";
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
    >
      {visibleReferences.map((reference, index) => {
        const IconComponent = getActivityReferenceIcon(reference.type);
        const typeLabel = REFERENCE_TYPE_LABELS[reference.type] ?? "Reference";
        const referenceTone = getReferenceTone(reference.type);
        const byline =
          formatMatchSummary(reference) ??
          formatPlaceOrEventMeta(reference) ??
          [reference.creator, reference.year].filter(Boolean).join(", ");
        const rowClass = GRID_CARD_ROWS[index];

        const imageObj =
          typeof reference.image === "object" && reference.image !== null
            ? reference.image
            : null;
        // What the reference is here: the page's own note on it (a part's
        // place, a member's role), else its summary. The picture's credit
        // stays with the picture, on the reference's page.
        const summary = notes?.[reference.id] ?? reference.description;

        const content = (
          <GridCardSection
            className="surface-row grid h-full grid-cols-3 grid-rows-1 gap-2"
            flush={true}
          >
            {imageObj ? (
              <Media
                className="media-frame flex h-full items-center justify-center"
                frame={MEDIA_FRAMES.thumbnail}
                logo={showsLogo(reference.type)}
                resource={imageObj}
                size={CARD_THUMBNAIL_IMAGE_SIZE}
                subject={referenceMediaSubject(reference.type)}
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
              <h2 className="ui-drawn-title tone-heading line-clamp-2 text-sm font-medium">
                {reference.title}
              </h2>
              {byline ? (
                <p className="tone-muted line-clamp-1 text-xs">{byline}</p>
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
