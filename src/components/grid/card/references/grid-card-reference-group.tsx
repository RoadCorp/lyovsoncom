import { GridCard } from "@/components/grid/card";
import { getActivityReferenceIcon } from "@/components/grid/card/activity/shared";
import { IntentLink } from "@/components/intent-link";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { REFERENCE_ROW_IMAGE_SIZE } from "@/components/Media/image-sizes";
import {
  hasReferencePicture,
  ReferencePicture,
} from "@/components/Media/reference-picture";
import { Lozenge } from "@/components/ornaments";
import type { Reference } from "@/payload-types";
import { formatMatchCaption, formatPlaceOrEventMeta } from "@/utilities/match";
import type { ReferenceTaxonomyEntry } from "@/utilities/reference-taxonomy";
import { referenceRoute, transitionTypes } from "@/utilities/routes";

/** One line: an entity by what it is, a work by its maker and year. */
function describe(reference: Reference, role: ReferenceTaxonomyEntry["role"]) {
  const made = [reference.creator, reference.year].filter(Boolean).join(", ");
  const description = reference.description?.trim();
  return (
    formatMatchCaption(reference) ??
    formatPlaceOrEventMeta(reference) ??
    (role === "entity" ? description || made : made || description)
  );
}

/**
 * One kind in the references directory: every entry on one card across the
 * grid, its rows in as many columns as the grid has. The kind is named once,
 * on a legend that stays in view while its rows scroll past.
 */
export function GridCardReferenceGroup({
  meta,
  references,
}: {
  meta: ReferenceTaxonomyEntry;
  references: Reference[];
}) {
  return (
    <GridCard
      aria-label={meta.pluralLabel}
      as="section"
      className="surface-card-framed reference-group"
      id={`kind-${meta.slug}`}
      variant="content"
    >
      <h2 className="surface-card-legend surface-plate reference-group-legend">
        <Lozenge className="ornament-gilt" size={6} />
        <span>
          {meta.pluralLabel} · {references.length}
        </span>
        <Lozenge className="ornament-gilt" size={6} />
      </h2>
      <ul className="reference-group-rows">
        {references.map((reference) => {
          const Icon = getActivityReferenceIcon(reference.type);
          const line = describe(reference, meta.role);
          return (
            <li key={reference.id}>
              <IntentLink
                className="group ui-interactive surface-row reference-group-row"
                href={referenceRoute(reference.slug)}
                transitionTypes={[transitionTypes.drillIn]}
              >
                <span className="reference-group-picture">
                  {hasReferencePicture(reference) ? (
                    <ReferencePicture
                      frame={MEDIA_FRAMES.thumbnail}
                      reference={reference}
                      size={REFERENCE_ROW_IMAGE_SIZE}
                    />
                  ) : (
                    <Icon
                      aria-hidden="true"
                      className="tone-muted mx-auto h-6 w-6"
                    />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="ui-drawn-title tone-heading line-clamp-2 font-serif text-base/tight font-medium">
                    {reference.title}
                  </span>
                  {line ? (
                    <span className="tone-muted line-clamp-1 text-xs">
                      {line}
                    </span>
                  ) : null}
                </span>
              </IntentLink>
            </li>
          );
        })}
      </ul>
    </GridCard>
  );
}
