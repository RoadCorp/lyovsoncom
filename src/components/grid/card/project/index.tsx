import { BriefcaseBusiness, ExternalLink } from "lucide-react";
import { ViewTransition } from "react";
import { GridCard } from "@/components/grid/card";
import {
  CardByline,
  CardInitialPlate,
  ClampWords,
  GridCardCaptioned,
} from "@/components/grid/card/caption";
import {
  HeroEyebrow,
  HeroStage,
  heroTitleProps,
} from "@/components/grid/card/hero/hero-stage";
import { GridCardLead, leadTitleProps } from "@/components/grid/card/lead";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_HERO_PANELS } from "@/components/grid/layout";
import { IntentLink } from "@/components/intent-link";
import { Media } from "@/components/Media";
import { CARD_FULL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import { MediaFallback } from "@/components/Media/media-fallback";
import { TechTag } from "@/components/tech-tag";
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

// A byline line holds the client and the top of the stack.
const CARD_STACK = 3;

/**
 * Portfolio work shows its screenshot whole on a mat (on the card, the lead
 * and the hero alike, so the shared-media transition never crops mid-way);
 * a writing series fills its frame with cover art.
 */
function showsScreenshot(project: Pick<ProjectCardData, "kind">) {
  return project.kind !== "series";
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
              <TechTag key={item} name={item} />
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
              mounted={showsScreenshot(project)}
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
  const { client, description, image, name, slug } = project;
  if (!slug) {
    return null;
  }

  const projectHref = projectRoute(slug);
  const years = formatProjectYears(project);
  const stack = project.stack?.filter(Boolean) ?? [];
  // A series has no site of its own to name, so it names what it is.
  const eyebrow =
    project.kind === "series" ? "Writing series" : getProjectHost(project.url);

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
      <GridCardCaptioned
        byline={
          <CardByline
            client={client}
            items={stack
              .slice(0, CARD_STACK)
              .map((item) => ({ key: item, label: item }))}
          />
        }
        className={className}
        dek={description}
        eyebrow={
          eyebrow ? <span className="card-eyebrow">{eyebrow}</span> : null
        }
        media={
          image && typeof image === "object" ? (
            // Pointer shortcut only: the title link is the card's one tab stop.
            <IntentLink
              aria-hidden="true"
              className="group block h-full overflow-hidden rounded-lg"
              href={projectHref}
              tabIndex={-1}
              transitionTypes={[transitionTypes.drillIn]}
            >
              <ProjectPicture
                image={image}
                loading={loading}
                mounted={showsScreenshot(project)}
                priority={priority}
                size={CARD_FULL_IMAGE_SIZE}
                slug={slug}
              />
            </IntentLink>
          ) : (
            <CardInitialPlate title={name} />
          )
        }
        title={
          <IntentLink
            aria-label={`View ${name} project`}
            className="card-caption-title group"
            href={projectHref}
            transitionTypes={[transitionTypes.drillIn]}
          >
            <ViewTransition
              name={getProjectTitleTransitionName(slug)}
              {...frontendViewTransitionClasses.sharedTitle}
            >
              <h2 className="card-title ui-drawn-title tone-heading text-lg">
                <ClampWords text={name} />
              </h2>
            </ViewTransition>
          </IntentLink>
        }
        when={years}
      />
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
          mounted={showsScreenshot(project)}
          slug={slug}
        />

        <HeroStage>
          {/* Set as the post and reference heroes are: the eyebrow, then
              the title at the hero's fluid size, then the standfirst. */}
          <div className="flex h-full flex-col gap-4">
            {/* What it is and when, as a reference's type and year; the
                role, often a long list, is the byline under the title. */}
            <HeroEyebrow>
              <span className="card-eyebrow" key="kind">
                {project.kind === "series" ? "Series" : "Project"}
              </span>
              {years ? (
                <span className="tone-muted" key="years">
                  {years}
                </span>
              ) : null}
            </HeroEyebrow>
            <div className="flex flex-1 flex-col justify-center gap-3">
              <ViewTransition
                name={getProjectTitleTransitionName(slug)}
                {...frontendViewTransitionClasses.sharedTitle}
              >
                <h2
                  className={`tone-heading text-balance ${heroTitleProps(name).className}`}
                  style={heroTitleProps(name).style}
                >
                  {name}
                </h2>
              </ViewTransition>
              {project.role ? (
                <p className="tone-muted text-sm text-pretty">{project.role}</p>
              ) : null}
              {description ? (
                <p className="tone-muted text-base leading-relaxed text-pretty">
                  {description}
                </p>
              ) : null}
            </div>
            {project.url && host ? (
              <a
                aria-label={`Visit ${host} (opens in a new tab)`}
                className={buttonVariants({
                  className: "self-start",
                  size: "pill",
                  variant: "raised",
                })}
                href={project.url}
                rel="noopener"
                target="_blank"
              >
                <span>Visit {host}</span>
                <ExternalLink aria-hidden="true" className="h-4 w-4" />
              </a>
            ) : null}
          </div>
        </HeroStage>
      </GridCard>
    </ViewTransition>
  );
};
