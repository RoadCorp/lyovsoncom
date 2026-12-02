import { Mail } from "lucide-react";
import type { Metadata } from "next";
import { CopyEmailButton } from "@/components/copy-email-button";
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
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { generateBreadcrumbSchema } from "@/utilities/generate-json-ld";
import type { PublicProfile } from "@/utilities/get-lyovson-profile";
import { getLyovsonProfile } from "@/utilities/get-lyovson-profile";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import {
  aboutRoute,
  absoluteUrl,
  contactRoute,
  FOLLOW_AND_FEEDS_ID,
  homeRoute,
  lyovsonContactRoute,
  lyovsonRoute,
  nowRoute,
  privacyPolicyRoute,
  transitionTypes,
} from "@/utilities/routes";
import {
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";
import {
  getLyovsonContactEmail,
  PUBLIC_CONTACT_EMAIL,
} from "@/utilities/site-config";
import { SOCIAL_ICON_MAP } from "@/utilities/social-icons";

export const prefetch = "partial";

const MAX_SOCIAL_LINKS = 3;

function PersonContactCard({ profile }: { profile: PublicProfile }) {
  const contactEmail = getLyovsonContactEmail(profile.username);
  const socialLinks = (profile.socialLinks || []).slice(0, MAX_SOCIAL_LINKS);

  // The legend names the card's role; the heading names the person.
  return (
    <GridCard className="grid-card--phone-auto" frameLabel="Direct line">
      <GridCardSection className="surface-rail-panel relative col-span-3 row-span-3 flex flex-col gap-4">
        <div className="space-y-2 text-center">
          <IntentLink
            className="card-title ui-drawn-title tone-heading text-lg"
            href={lyovsonRoute(profile.username)}
            transitionTypes={[transitionTypes.section]}
          >
            {profile.name}
          </IntentLink>
          <Lozenge className="ornament-gilt mx-auto block" size={6} />
        </div>

        <ul className="flex flex-col gap-2">
          <li>
            <a
              className={buttonVariants({
                variant: "raised",
                size: "row",
                className: "w-full font-normal",
              })}
              href={`mailto:${contactEmail}`}
            >
              <Mail aria-hidden="true" className="h-4 w-4" />
              <span>{contactEmail}</span>
            </a>
          </li>
          {socialLinks.map((link) => {
            const iconConfig = SOCIAL_ICON_MAP[link.platform];
            if (!iconConfig) {
              return null;
            }
            const Icon = iconConfig.icon;
            return (
              <li key={link.url}>
                <a
                  className={buttonVariants({
                    variant: "raised",
                    size: "row",
                    className: "w-full font-normal",
                  })}
                  href={link.url}
                  rel="noopener"
                  target="_blank"
                >
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  <span>{iconConfig.label}</span>
                </a>
              </li>
            );
          })}
        </ul>

        <div className="hero-footer mt-auto pt-3">
          <LinkLine
            label={`${profile.name}'s contact page`}
            links={[
              {
                href: lyovsonContactRoute(profile.username),
                text: `${profile.name.split(" ")[0]}’s contact page`,
              },
            ]}
          />
        </div>
      </GridCardSection>
    </GridCard>
  );
}

async function ContactPageContent() {
  const [rafa, jess] = await Promise.all([
    getLyovsonProfile("rafa"),
    getLyovsonProfile("jess"),
  ]);

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl(homeRoute()) },
    { name: "Contact" },
  ]);

  return (
    <>
      <JsonLd data={breadcrumbSchema} />

      {/* Six units: two full rows of three, so wider grids keep three columns. */}
      <GridCard className="grid-width-3" crest={true} slot="hero">
        <GridCardSection
          className={cn(
            "surface-nav-stage relative flex flex-col items-center justify-center gap-3 text-center",
            GRID_HERO_PANELS.media
          )}
        >
          <div className="flex flex-col items-center gap-3">
            <MonogramPlate />
            <span className="card-eyebrow type-eyebrow">Correspondence</span>
            <p className="tone-muted max-w-[26ch] text-xs leading-relaxed">
              Notes, collaborations, reading recommendations, and thoughtful
              replies are always welcome.
            </p>
          </div>
        </GridCardSection>

        <HeroStage>
          <div className="flex h-full flex-col justify-between gap-4">
            <p className="type-eyebrow flex items-center gap-2">
              <span className="card-eyebrow">Contact</span>
              <Lozenge className="ornament-gilt" size={6} />
              <span className="tone-muted">Family Desk</span>
            </p>

            <div className="space-y-3">
              <h1 className="tone-heading text-xl md:text-2xl">Write to Us</h1>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {/* A pill, as the Copy beside it and every hero's action. */}
                <a
                  className={buttonVariants({
                    variant: "raised",
                    size: "pill",
                  })}
                  href={`mailto:${PUBLIC_CONTACT_EMAIL}`}
                >
                  <Mail aria-hidden="true" className="h-4 w-4" />
                  <span>{PUBLIC_CONTACT_EMAIL}</span>
                </a>
                <CopyEmailButton email={PUBLIC_CONTACT_EMAIL} />
              </div>
            </div>

            <div className="hero-footer pt-3">
              <LinkLine
                label="Elsewhere"
                links={[
                  { href: aboutRoute(), text: "About" },
                  { href: nowRoute(), text: "Now" },
                ]}
              />
            </div>
          </div>
        </HeroStage>
      </GridCard>

      {rafa ? <PersonContactCard profile={rafa} /> : null}
      {jess ? <PersonContactCard profile={jess} /> : null}

      <GridCard
        className="grid-card--phone-auto scroll-mt-(--grid-gap)"
        frameLabel="Follow & Feeds"
        id={FOLLOW_AND_FEEDS_ID}
      >
        <GridCardSection className="surface-rail-panel relative col-span-3 row-span-3 flex flex-col gap-4">
          <div className="space-y-2 text-center">
            <h2 className="tone-heading card-title text-lg">
              Stay in the Loop
            </h2>
            <Lozenge className="ornament-gilt mx-auto block" size={6} />
            <p className="tone-muted text-xs leading-relaxed">
              Subscribe in any feed reader — no algorithms or newsletters
              required.
            </p>
          </div>

          <FeedLinksGrid />

          <div className="hero-footer mt-auto pt-3">
            <LinkLine
              label="Policy"
              links={[{ href: privacyPolicyRoute(), text: "Privacy Policy" }]}
            />
          </div>
        </GridCardSection>
      </GridCard>
    </>
  );
}

export default function ContactPage() {
  return (
    <PublicPageBoundary skeleton="page">
      <ContactPageContent />
    </PublicPageBoundary>
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "Contact",
    description:
      "Reach Rafa and Jess Lyóvson by email or through their public channels.",
    canonicalPath: contactRoute(),
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow: "Correspondence",
        title: "Contact Lyóvson.com",
        meta: PUBLIC_CONTACT_EMAIL,
      }),
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      alt: "Contact Lyóvson.com",
    },
  }),
};
