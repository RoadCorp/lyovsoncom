import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { FeedLinksGrid } from "@/components/feed-links-grid";
import {
  GRID_HERO_PANELS,
  GridCard,
  GridCardSection,
  HeroStage,
} from "@/components/grid";
import { IntentLink } from "@/components/intent-link";
import { JsonLd } from "@/components/json-ld";
import { LinkLine } from "@/components/link-line";
import { Lozenge, MonogramPlate } from "@/components/ornaments";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import { ShortcutsToggle } from "@/components/shortcuts-toggle";
import { cn } from "@/lib/utils";
import type { Media } from "@/payload-types";
import { generateBreadcrumbSchema } from "@/utilities/generate-json-ld";
import { getActivityCount } from "@/utilities/get-activity";
import type { PublicProfile } from "@/utilities/get-lyovson-profile";
import { getLyovsonProfile } from "@/utilities/get-lyovson-profile";
import { getPostCount } from "@/utilities/get-post";
import { getProjects } from "@/utilities/get-projects";
import { getLyovsonVoiceClass } from "@/utilities/lyovson-person";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import {
  aboutRoute,
  absoluteUrl,
  activitiesRoute,
  contactRoute,
  homeRoute,
  lyovsonActivitiesRoute,
  lyovsonBioRoute,
  lyovsonPostsRoute,
  lyovsonRoute,
  nowRoute,
  postsRoute,
  privacyPolicyRoute,
  projectsRoute,
  referencesRoute,
  transitionTypes,
} from "@/utilities/routes";
import {
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

export const prefetch = "partial";

function PersonAboutCard({ profile }: { profile: PublicProfile }) {
  const avatarMedia =
    profile.avatar && typeof profile.avatar === "object"
      ? (profile.avatar as Media)
      : null;

  const voice = getLyovsonVoiceClass(profile.font);

  // The legend names the card's role; the heading names the person.
  return (
    <GridCard className="grid-card--phone-auto" frameLabel="Co-author">
      <GridCardSection className="surface-title-stage col-span-full row-span-full flex flex-col items-center justify-between gap-4 text-center">
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          {avatarMedia?.url ? (
            <div className="media-frame h-20 w-20 overflow-hidden rounded-full">
              <span className="media-picture">
                <Image
                  alt=""
                  className="media-image h-full w-full object-cover object-top"
                  height={80}
                  src={avatarMedia.url}
                  width={80}
                />
              </span>
            </div>
          ) : null}
          <IntentLink
            className="card-title ui-drawn-title tone-heading text-xl"
            href={lyovsonRoute(profile.username)}
            transitionTypes={[transitionTypes.section]}
          >
            {profile.name}
          </IntentLink>
          {profile.quote ? (
            <p
              className={cn(
                "card-dek line-clamp-none max-w-[28ch] text-balance",
                voice
              )}
            >
              {profile.quote}
            </p>
          ) : null}
        </div>

        <div className="hero-footer w-full pt-3">
          <LinkLine
            label={`${profile.name}'s pages`}
            links={[
              { href: lyovsonBioRoute(profile.username), text: "Bio" },
              { href: lyovsonPostsRoute(profile.username), text: "Posts" },
              {
                href: lyovsonActivitiesRoute(profile.username),
                text: "Activities",
              },
            ]}
          />
        </div>
      </GridCardSection>
    </GridCard>
  );
}

/** A count over its label, as a register's tally sets it. */
function Tally({ items }: { items: { label: string; value: number }[] }) {
  return (
    <dl className="tally tally--counts">
      {items.map((item) => (
        <div className="tally-item" key={item.label}>
          <dt className="type-eyebrow tone-muted">{item.label}</dt>
          <dd className="tally-value">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

async function AboutPageContent() {
  const [rafa, jess, postCount, activityCount, projects] = await Promise.all([
    getLyovsonProfile("rafa"),
    getLyovsonProfile("jess"),
    getPostCount(),
    getActivityCount(),
    getProjects(),
  ]);

  const projectCount = projects?.length ?? 0;

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl(homeRoute()) },
    { name: "About" },
  ]);

  return (
    <>
      <JsonLd data={breadcrumbSchema} />

      {/* Nine units: the colophon fills three rows of three, so wider
          grids keep three columns (grid.css). */}
      <GridCard className="grid-width-3" crest={true} slot="hero">
        <GridCardSection
          className={cn(
            "surface-nav-stage relative flex flex-col items-center justify-center gap-3 text-center",
            GRID_HERO_PANELS.media
          )}
        >
          <div className="flex flex-col items-center gap-3">
            <MonogramPlate />
            <span className="card-eyebrow type-eyebrow">Family Archive</span>
            <p className="tone-muted max-w-[26ch] text-xs leading-relaxed">
              Rafa &amp; Jess Lyóvson&rsquo;s shared notebook, on a domain of
              its own.
            </p>
          </div>
        </GridCardSection>

        <HeroStage>
          <div className="flex h-full flex-col justify-between gap-4">
            <p className="type-eyebrow flex items-center gap-2">
              <span className="card-eyebrow">About</span>
              <Lozenge className="ornament-gilt" size={6} />
              <span className="tone-muted">Colophon</span>
            </p>

            <div className="space-y-3">
              <h1 className="tone-heading text-xl md:text-2xl">Lyóvson.com</h1>
              <p className="tone-body text-sm leading-relaxed">
                A shared home for our essays, notes, reviews, studio projects,
                and the books, films, music, and games we keep coming back to.
              </p>
            </div>

            <div className="hero-footer pt-3">
              <LinkLine
                label="Sections"
                links={[
                  { href: postsRoute(), text: "Posts" },
                  { href: activitiesRoute(), text: "Activities" },
                  { href: referencesRoute(), text: "References" },
                  { href: projectsRoute(), text: "Projects" },
                  { href: nowRoute(), text: "Now" },
                ]}
              />
            </div>
          </div>
        </HeroStage>
      </GridCard>

      {rafa ? <PersonAboutCard profile={rafa} /> : null}
      {jess ? <PersonAboutCard profile={jess} /> : null}

      <GridCard className="grid-card--phone-auto" frameLabel="Archive">
        <GridCardSection className="surface-rail-panel relative col-span-3 row-span-3 flex flex-col justify-between gap-4 text-center">
          <div className="flex flex-1 flex-col items-center justify-center gap-3">
            <Tally
              items={[
                { label: "Posts", value: postCount.totalDocs },
                { label: "Activities", value: activityCount.totalDocs },
                { label: "Projects", value: projectCount },
              ]}
            />

            <Lozenge className="ornament-gilt mx-auto block" size={6} />

            <p className="tone-muted max-w-[28ch] text-xs leading-relaxed">
              Every post, reading log, and studio case study is archived on our
              own domain, backed by open feeds.
            </p>
          </div>

          <div className="hero-footer flex items-center justify-center pt-3">
            <IntentLink
              className="ui-meta-link type-eyebrow"
              href={nowRoute()}
              transitionTypes={[transitionTypes.section]}
            >
              <span>What we&rsquo;re up to now</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </IntentLink>
          </div>
        </GridCardSection>
      </GridCard>

      <GridCard
        className="grid-card--phone-auto"
        frameLabel="Syndication & Keys"
      >
        <GridCardSection className="surface-rail-panel relative col-span-3 row-span-3 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <h2 className="type-eyebrow card-eyebrow">Feeds &amp; Formats</h2>
            <FeedLinksGrid />
          </div>

          <Lozenge className="ornament-gilt mx-auto block" size={6} />

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="type-eyebrow card-eyebrow">Keyboard Shortcuts</h2>
              <ShortcutsToggle />
            </div>
            <dl className="tally">
              {[
                ["/", "Search"],
                ["M", "Menu"],
                ["T", "Theme"],
              ].map(([key, action]) => (
                <div className="tally-item" key={key}>
                  <dt>
                    <kbd className="kbd-key">{key}</kbd>
                  </dt>
                  <dd className="tone-muted text-xs">{action}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="hero-footer pt-3">
            <LinkLine
              label="Site"
              links={[
                { href: contactRoute(), text: "Contact" },
                { href: privacyPolicyRoute(), text: "Privacy Policy" },
              ]}
            />
          </div>
        </GridCardSection>
      </GridCard>

      <GridCard
        className="grid-card--phone-auto"
        frameLabel="Typography & Craft"
      >
        <GridCardSection className="surface-rail-panel relative col-span-3 row-span-3 flex flex-col justify-center gap-6">
          <div className="space-y-2.5">
            <h2 className="type-eyebrow card-eyebrow">Type Specimen</h2>
            <p className="tone-heading font-serif text-lg font-semibold">
              Newsreader
            </p>
            <p className="tone-body text-sm">
              Newsreader for titles &amp; essays, IBM Plex Sans for the
              interface
            </p>
            <p className="type-eyebrow tone-muted">
              IBM Plex Mono · Eyebrows &amp; Code
            </p>
          </div>

          <Lozenge className="ornament-gilt mx-auto block" size={6} />

          <div className="space-y-1.5">
            <h2 className="type-eyebrow card-eyebrow">Architecture</h2>
            <p className="tone-muted text-xs leading-relaxed">
              Built on a 400px archival card grid with Next.js, Payload CMS,
              Postgres + pgvector semantic search, and self-hosted fonts.
            </p>
          </div>
        </GridCardSection>
      </GridCard>

      <GridCard className="grid-card--phone-auto" frameLabel="Credits">
        <GridCardSection className="surface-rail-panel relative col-span-3 row-span-3 flex flex-col justify-center gap-6">
          {/* TMDB's terms require attribution with its notice and logo. */}
          <div className="space-y-3">
            <h2 className="type-eyebrow card-eyebrow">Media Metadata</h2>
            <Image
              alt="TMDB"
              height={18}
              src="/credits/tmdb.svg"
              unoptimized
              width={139}
            />
            <p className="tone-muted text-sm leading-relaxed">
              Film and TV details and posters come from TMDB. This website uses
              TMDB and the TMDB APIs but is not endorsed, certified, or
              otherwise approved by TMDB.
            </p>
          </div>

          <Lozenge className="ornament-gilt mx-auto block" size={6} />

          <div className="space-y-1.5">
            <h2 className="type-eyebrow card-eyebrow">
              Catalog Sources &amp; Marks
            </h2>
            <p className="tone-muted text-xs leading-relaxed">
              Books, albums, games, podcasts, and other entries pull metadata
              and artwork from Open Library, MusicBrainz, IGDB, Apple Podcasts,
              and Wikidata/Wikimedia Commons. Cover art, club crests, logos, and
              wordmarks are used solely for editorial identification and belong
              to their respective owners.
            </p>
          </div>
        </GridCardSection>
      </GridCard>
    </>
  );
}

export default function AboutPage() {
  return (
    <PublicPageBoundary skeleton="page">
      <AboutPageContent />
    </PublicPageBoundary>
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "About",
    description:
      "About Lyóvson.com — the shared family notebook, reading ledger, and studio archive of Rafa and Jess Lyóvson.",
    canonicalPath: aboutRoute(),
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow: "Colophon",
        title: "About Lyóvson.com",
        meta: "Family Notebook & Studio Archive",
      }),
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      alt: "About Lyóvson.com",
    },
  }),
};
