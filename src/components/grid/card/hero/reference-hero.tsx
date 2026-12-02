import { ArrowLeft, ExternalLink } from "lucide-react";
import { Fragment, ViewTransition } from "react";
import {
  REFERENCE_TYPE_LABELS,
  referenceMediaSubject,
  showsLogo,
} from "@/collections/References/fields/type";
import { AppLink } from "@/components/app-link";
import { GridCard } from "@/components/grid/card";
import { getActivityReferenceIcon } from "@/components/grid/card/activity/shared";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_HERO_PANELS } from "@/components/grid/layout";
import { IntentLink } from "@/components/intent-link";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { CARD_FULL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import { MediaFallback } from "@/components/Media/media-fallback";
import { cn } from "@/lib/utils";
import type { Reference } from "@/payload-types";
import { cleanReferenceDescription } from "@/utilities/reference-description";
import { getWholes, groupCredits } from "@/utilities/reference-links";
import {
  activitiesRoute,
  referenceRoute,
  transitionTypes,
} from "@/utilities/routes";
import {
  frontendViewTransitionClasses,
  getReferenceMediaTransitionName,
  getReferenceTitleTransitionName,
} from "@/utilities/view-transitions";
import { HeroEyebrow, HeroStage, heroTitleProps } from "./hero-stage";

const WWW_PREFIX = /^www\./u;

/** "wikipedia.org" from a reference's external link, for its label. */
function linkHost(url: string) {
  try {
    return new URL(url).hostname.replace(WWW_PREFIX, "");
  } catch {
    return null;
  }
}

const REFERENCE_LINK_CLASS = "content-link font-medium";

function ReferenceLink({ reference }: { reference: Reference }) {
  return (
    <AppLink
      className={REFERENCE_LINK_CLASS}
      href={referenceRoute(reference.slug)}
      prefetch={false}
    >
      {reference.title}
    </AppLink>
  );
}

/** "A, B and C" with each name linked. */
function LinkedList({ references }: { references: Reference[] }) {
  return references.map((reference, index) => (
    <Fragment key={reference.id}>
      {index > 0 && (index === references.length - 1 ? " and " : ", ")}
      <ReferenceLink reference={reference} />
    </Fragment>
  ));
}

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** Linked credits, else the creator as text. */
function ReferenceByline({ reference }: { reference: Reference }) {
  const groups = groupCredits(reference.credits);
  if (groups.length === 0) {
    return reference.creator ? (
      <p className="tone-muted text-sm">{reference.creator}</p>
    ) : null;
  }
  return (
    <p className="tone-muted line-clamp-2 text-sm">
      {groups.map((group, index) => (
        <Fragment key={group.phrase}>
          {index > 0 ? " · " : null}
          {index === 0 ? capitalize(group.phrase) : group.phrase}{" "}
          <LinkedList references={group.agents} />
        </Fragment>
      ))}
    </p>
  );
}

/** "#8 in Cormoran Strike", or "Part of …" without a place. */
function ReferenceWholes({ reference }: { reference: Reference }) {
  const wholes = getWholes(reference);
  if (wholes.length === 0) {
    return null;
  }
  return (
    <p className="tone-muted line-clamp-2 text-sm">
      {wholes.map(({ note, reference: whole }, index) => (
        <Fragment key={whole.id}>
          {index > 0 ? " · " : null}
          {note ? `${note} in ` : "Part of "}
          <ReferenceLink reference={whole} />
        </Fragment>
      ))}
    </p>
  );
}

export const GridCardHeroReference = ({
  className,
  reference,
}: {
  className?: string;
  reference: Reference;
}) => {
  if (!reference.slug) {
    return null;
  }

  const image =
    reference.image && typeof reference.image === "object"
      ? reference.image
      : null;
  const typeLabel = REFERENCE_TYPE_LABELS[reference.type] ?? "Reference";
  const host = reference.url ? linkHost(reference.url) : null;
  const cleanedDescription = cleanReferenceDescription(reference.description, {
    creator: reference.creator,
    year: reference.year,
  });

  return (
    <GridCard
      className={cn("grid-width-3", className)}
      crest={true}
      slot="hero"
    >
      <GridCardSection className={GRID_HERO_PANELS.media} flush={true}>
        <ViewTransition
          name={getReferenceMediaTransitionName(reference.slug)}
          {...frontendViewTransitionClasses.sharedMedia}
        >
          {image ? (
            <Media
              className="media-frame flex h-full items-center justify-center"
              credit={true}
              frame={MEDIA_FRAMES.hero}
              logo={showsLogo(reference.type)}
              priority={true}
              resource={image}
              size={CARD_FULL_IMAGE_SIZE}
              subject={referenceMediaSubject(reference.type)}
            />
          ) : (
            <MediaFallback
              icon={getActivityReferenceIcon(reference.type)}
              label={typeLabel}
            />
          )}
        </ViewTransition>
      </GridCardSection>

      <HeroStage>
        <div className="flex h-full flex-col gap-4">
          <div className="flex flex-col items-start gap-1.5">
            <IntentLink
              aria-label="Back to activities"
              className="hero-back-link"
              href={activitiesRoute()}
              transitionTypes={[transitionTypes.navBack]}
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Activities</span>
            </IntentLink>
            <HeroEyebrow>
              <span className="card-eyebrow" key="type">
                {typeLabel}
              </span>
              {reference.year ? (
                <span className="tone-muted" key="year">
                  {reference.year}
                </span>
              ) : null}
            </HeroEyebrow>
          </div>
          <div className="flex flex-1 flex-col justify-center gap-3">
            <ViewTransition
              name={getReferenceTitleTransitionName(reference.slug)}
              {...frontendViewTransitionClasses.sharedTitle}
            >
              <h1
                className={cn(
                  "tone-heading text-balance",
                  heroTitleProps(reference.title).className
                )}
                style={heroTitleProps(reference.title).style}
              >
                {reference.title}
              </h1>
            </ViewTransition>
            <ReferenceByline reference={reference} />
            <ReferenceWholes reference={reference} />
            {cleanedDescription ? (
              <p className="tone-muted line-clamp-3 text-sm">
                {cleanedDescription}
              </p>
            ) : null}
          </div>
          {reference.url && host ? (
            <a
              className="ui-meta-link type-eyebrow inline-flex items-center gap-1.5 self-start"
              href={reference.url}
              rel="noopener"
              target="_blank"
            >
              {host}
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : null}
        </div>
      </HeroStage>
    </GridCard>
  );
};
