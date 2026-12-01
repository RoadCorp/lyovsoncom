import {
  BriefcaseBusiness,
  Building2,
  Calendar,
  ExternalLink,
} from "lucide-react";
import { ViewTransition } from "react";
import { GridCard } from "@/components/grid/card";
import { HeroStage } from "@/components/grid/card/hero/hero-stage";
import { GridCardLead, leadTitleProps } from "@/components/grid/card/lead";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_HERO_PANELS } from "@/components/grid/layout";
import { IntentLink } from "@/components/intent-link";
import { Media } from "@/components/Media";
import {
  CARD_COVER_IMAGE_SIZE,
  CARD_FULL_IMAGE_SIZE,
} from "@/components/Media/image-sizes";
import { MediaFallback } from "@/components/Media/media-fallback";
import { Lozenge } from "@/components/ornaments";
import { TechPill } from "@/components/tech-pill";
import { TopicPill } from "@/components/topic-pill";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Project } from "@/payload-types";
import type { ProjectCardData } from "@/utilities/get-projects";
import {
  formatProjectYears,
  getProjectHost,
} from "@/utilities/project-display";
import { projectRoute, transitionTypes } from "@/utilities/routes";
import {
  frontendViewTransitionClasses,
  getArchiveCardTransitionName,
  getProjectMediaTransitionName,
  getProjectTitleTransitionName,
} from "@/utilities/view-transitions";

// A card's rail fits three pills, like a post card's topics.
const MAX_CARD_STACK = 3;

/** Top of the stack and the project's years and client, like a post's rail. */
function ProjectCardRail({
  client,
  stack,
  years,
}: {
  client?: string | null;
  stack: string[];
  years: string | null;
}) {
  // Leave room for the "+N" pill instead of clipping a fourth entry.
  const visible =
    stack.length > MAX_CARD_STACK ? stack.slice(0, MAX_CARD_STACK - 1) : stack;
  const hidden = stack.length - visible.length;

  return (
    <>
      <GridCardSection className="surface-rail-panel card-rail-stack card-topic-stack col-start-3 col-end-4 row-start-1 row-end-2">
        {visible.map((item) => (
          <TechPill className="w-full" key={item} name={item} />
        ))}
        {hidden > 0 ? (
          <TopicPill>
            <span aria-hidden="true">+{hidden}</span>
            <span className="sr-only">
              Also built with {stack.slice(visible.length).join(", ")}
            </span>
          </TopicPill>
        ) : null}
      </GridCardSection>
      <GridCardSection className="surface-rail-panel card-rail-stack card-meta-stack col-start-3 col-end-4 row-start-2 row-end-3">
        {years ? (
          <div className="tone-muted flex flex-col items-center gap-1 text-center">
            <Calendar aria-hidden="true" className="h-4 w-4 shrink-0" />
            {/* A range reads as one figure: never broken at its dash. The
                icon sits above it, so the whole cell width carries it. */}
            <span className="text-label whitespace-nowrap">{years}</span>
          </div>
        ) : null}
        {client ? (
          <div className="tone-muted flex flex-col items-center gap-1 text-center">
            <Building2 aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span className="text-label line-clamp-2 leading-tight">
              {client}
            </span>
          </div>
        ) : null}
      </GridCardSection>
    </>
  );
}

/**
 * Portfolio work shows its screenshot whole on a mat (on the card and its
 * hero alike, so the shared-media transition never crops mid-way); a writing
 * series fills its frame with cover art.
 */
function hasProjectRail(project: ProjectCardData) {
  const stack = project.stack?.filter(Boolean) ?? [];
  return (
    project.kind !== "series" &&
    (stack.length > 0 || Boolean(formatProjectYears(project)))
  );
}

/**
 * A project's picture. A site's screenshot is mounted whole, so its wordmark
 * is never cropped; a series' cover art fills its frame.
 */
function ProjectPicture({
  image,
  loading,
  mounted,
  priority,
  size,
  slug,
}: {
  image: Exclude<ProjectCardData["image"], number | null | undefined>;
  loading?: "lazy" | "eager";
  mounted: boolean;
  priority?: boolean;
  size: string;
  slug: string;
}) {
  return (
    <ViewTransition
      name={getProjectMediaTransitionName(slug)}
      {...frontendViewTransitionClasses.sharedMedia}
    >
      <Media
        className={cn(
          "media-frame flex h-full items-center justify-center",
          mounted && "media-frame--mounted"
        )}
        imgClassName={
          mounted
            ? "h-auto max-h-full w-auto max-w-full object-contain"
            : "h-full object-cover object-top"
        }
        pictureClassName={
          mounted ? "flex h-full w-full items-center justify-center" : "h-full"
        }
        resource={image}
        size={size}
        {...(loading ? { loading } : {})}
        {...(priority ? { priority } : {})}
      />
    </ViewTransition>
  );
}

/** The card's picture panel, or a bookplate when the project has none. */
function ProjectCardMedia({
  hasRail,
  image,
  loading,
  placement,
  priority,
  slug,
}: {
  hasRail: boolean;
  image: ProjectCardData["image"];
  loading?: "lazy" | "eager";
  placement: string;
  priority?: boolean;
  slug: string;
}) {
  return (
    <GridCardSection className={placement} flush={true}>
      {image && typeof image === "object" ? (
        <ProjectPicture
          image={image}
          loading={loading}
          mounted={hasRail}
          priority={priority}
          size={hasRail ? CARD_COVER_IMAGE_SIZE : CARD_FULL_IMAGE_SIZE}
          slug={slug}
        />
      ) : (
        <MediaFallback icon={BriefcaseBusiness} label="Project" />
      )}
    </GridCardSection>
  );
}

/**
 * The studio's newest project as the listing's lead spread: its picture
 * beside the host, years, name, description, client and stack.
 */
function GridCardProjectLead({
  priority,
  project,
}: {
  priority?: boolean;
  project: ProjectCardData;
}) {
  const { client, description, image, name, slug } = project;
  if (!slug) {
    return null;
  }
  const href = projectRoute(slug);
  const years = formatProjectYears(project);
  const stack = project.stack?.filter(Boolean) ?? [];
  const titleProps = leadTitleProps(name);
  // A series names what it is; a site its host, when it has one.
  const kind =
    project.kind === "series" ? "Writing series" : getProjectHost(project.url);

  return (
    <GridCardLead
      dek={description}
      eyebrow={[
        kind ? (
          <span className="card-eyebrow" key="kind">
            {kind}
          </span>
        ) : null,
        years ? (
          <span className="tone-muted" key="years">
            {years}
          </span>
        ) : null,
        client ? (
          <span className="tone-muted" key="client">
            {client}
          </span>
        ) : null,
      ].filter(Boolean)}
      footer={
        stack.length > 0 ? (
          <footer className="flex flex-wrap gap-1.5 pt-2">
            {stack.map((item) => (
              <TechPill key={item} name={item} />
            ))}
          </footer>
        ) : null
      }
      media={
        image && typeof image === "object" ? (
          // Pointer shortcut only: the title link is the card's one tab stop.
          <IntentLink
            aria-hidden="true"
            className="group block h-full overflow-hidden rounded-lg"
            href={href}
            tabIndex={-1}
            transitionTypes={[transitionTypes.drillIn]}
          >
            <ProjectPicture
              image={image}
              mounted={hasProjectRail(project)}
              priority={priority}
              size={CARD_FULL_IMAGE_SIZE}
              slug={slug}
            />
          </IntentLink>
        ) : null
      }
      title={
        <IntentLink
          aria-label={`View ${name} project`}
          className="group block"
          href={href}
          transitionTypes={[transitionTypes.drillIn]}
        >
          <ViewTransition
            name={getProjectTitleTransitionName(slug)}
            {...frontendViewTransitionClasses.sharedTitle}
          >
            <h2 className={titleProps.className} style={titleProps.style}>
              {name}
            </h2>
          </ViewTransition>
        </IntentLink>
      }
    />
  );
}

export interface GridCardProjectProps {
  className?: string;
  /** The listing's lead: a two-unit spread in the crest frame. */
  lead?: boolean;
  loading?: "lazy" | "eager";
  priority?: boolean;
  project: ProjectCardData;
}

export const GridCardProject = ({
  project,
  className,
  lead,
  loading,
  priority,
}: GridCardProjectProps) => {
  const { name, slug } = project;
  if (!slug) {
    return null;
  }

  const projectHref = projectRoute(slug);
  const years = formatProjectYears(project);
  const stack = project.stack?.filter(Boolean) ?? [];
  // A series has no site of its own to name, so it names what it is.
  const eyebrow =
    project.kind === "series" ? "Writing series" : getProjectHost(project.url);
  // Portfolio work gets the post card's rail; a writing series keeps the
  // full-width image.
  const hasRail = hasProjectRail(project);
  const mediaPlacement = hasRail
    ? "col-start-1 col-end-3 row-start-1 row-end-3"
    : "col-start-1 col-end-4 row-start-1 row-end-3";

  if (lead) {
    return (
      <ViewTransition
        name={getArchiveCardTransitionName("project", project.id)}
        {...frontendViewTransitionClasses.archiveCard}
      >
        <GridCardProjectLead priority={priority} project={project} />
      </ViewTransition>
    );
  }

  return (
    <ViewTransition
      name={getArchiveCardTransitionName("project", project.id)}
      {...frontendViewTransitionClasses.archiveCard}
    >
      <IntentLink
        aria-label={`View ${name} project`}
        className="group ui-interactive"
        href={projectHref}
        transitionTypes={[transitionTypes.drillIn]}
      >
        <GridCard as="article" className={className}>
          <ProjectCardMedia
            hasRail={hasRail}
            image={project.image}
            loading={loading}
            placement={mediaPlacement}
            priority={priority}
            slug={slug}
          />

          {hasRail ? (
            <ProjectCardRail
              client={project.client}
              stack={stack}
              years={years}
            />
          ) : null}

          <GridCardSection className="surface-title-stage col-start-1 col-end-4 row-start-3 row-end-4 flex h-full flex-col items-center justify-center gap-1.5 pt-5">
            {eyebrow ? (
              <span className="card-eyebrow type-eyebrow">{eyebrow}</span>
            ) : null}
            <ViewTransition
              name={getProjectTitleTransitionName(slug)}
              {...frontendViewTransitionClasses.sharedTitle}
            >
              <h2 className="card-title ui-drawn-title tone-heading text-center text-lg">
                {name}
              </h2>
            </ViewTransition>
            {!hasRail && years ? (
              <p className="card-eyebrow type-eyebrow">{years}</p>
            ) : null}
          </GridCardSection>
        </GridCard>
      </IntentLink>
    </ViewTransition>
  );
};

function ProjectHeroMedia({
  image,
  mounted,
  slug,
}: {
  image: ProjectCardData["image"];
  mounted: boolean;
  slug: string;
}) {
  if (!image || typeof image === "string") {
    return (
      <GridCardSection className={GRID_HERO_PANELS.media} flush={true}>
        <MediaFallback icon={BriefcaseBusiness} label="Project" />
      </GridCardSection>
    );
  }
  return (
    <GridCardSection className={GRID_HERO_PANELS.media} flush={true}>
      <ViewTransition
        name={getProjectMediaTransitionName(slug)}
        {...frontendViewTransitionClasses.sharedMedia}
      >
        <Media
          className={cn(
            "media-frame flex h-full items-center justify-center",
            mounted && "media-frame--mounted"
          )}
          imgClassName={
            mounted
              ? "h-auto max-h-full w-auto max-w-full object-contain"
              : "h-full object-cover"
          }
          pictureClassName={
            mounted
              ? "flex h-full w-full items-center justify-center"
              : "h-full"
          }
          priority={true}
          resource={image}
          size={CARD_FULL_IMAGE_SIZE}
        />
      </ViewTransition>
    </GridCardSection>
  );
}

export const GridCardProjectHero = ({
  className,
  project,
}: {
  className?: string;
  project: ProjectCardData & Pick<Project, "url">;
}) => {
  const { description, image, name, slug } = project;
  if (!slug) {
    return null;
  }

  const years = formatProjectYears(project);
  const host = getProjectHost(project.url);

  return (
    <ViewTransition
      name={getArchiveCardTransitionName("project-hero", project.id)}
      {...frontendViewTransitionClasses.anchor}
      enter="vt-enter"
    >
      <GridCard className={className} crest={true} slot="hero">
        <ProjectHeroMedia
          image={image}
          mounted={hasProjectRail(project)}
          slug={slug}
        />

        <HeroStage>
          <div className="flex h-full flex-col items-center justify-center">
            <div className="mx-auto w-full max-w-3xl space-y-4">
              <ViewTransition
                name={getProjectTitleTransitionName(slug)}
                {...frontendViewTransitionClasses.sharedTitle}
              >
                <h2 className="tone-heading line-clamp-3 text-center text-xl md:text-2xl">
                  {name}
                </h2>
              </ViewTransition>
              {project.role || years ? (
                <p className="card-eyebrow type-eyebrow flex flex-wrap items-center justify-center gap-2 text-center">
                  {project.role ? <span>{project.role}</span> : null}
                  {project.role && years ? (
                    <Lozenge className="ornament-gilt" size={6} />
                  ) : null}
                  {years ? <span>{years}</span> : null}
                </p>
              ) : null}
              {description ? (
                <Lozenge className="ornament-gilt mx-auto block" size={6} />
              ) : null}
              {description ? (
                <p className="tone-muted text-left text-base leading-relaxed">
                  {description}
                </p>
              ) : null}
              {project.url && host ? (
                <div className="flex justify-center">
                  <a
                    aria-label={`Visit ${host} (opens in a new tab)`}
                    className={buttonVariants({
                      variant: "raised",
                      size: "pill",
                    })}
                    href={project.url}
                    rel="noopener"
                    target="_blank"
                  >
                    <span>Visit {host}</span>
                    <ExternalLink aria-hidden="true" className="h-4 w-4" />
                  </a>
                </div>
              ) : null}
            </div>
          </div>
        </HeroStage>
      </GridCard>
    </ViewTransition>
  );
};
