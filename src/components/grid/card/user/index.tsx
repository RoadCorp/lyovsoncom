import { Mail, UserRound } from "lucide-react";
import { ViewTransition } from "react";
import { ActiveLinkLine } from "@/components/active-link-line";
import { GridCard } from "@/components/grid/card";
import { GridCardNavItem } from "@/components/grid/card/nav/grid-card-nav-item";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_HERO_PANELS } from "@/components/grid/layout";
import { Media } from "@/components/Media";
import { MEDIA_FRAMES } from "@/components/Media/fit";
import { CARD_FULL_IMAGE_SIZE } from "@/components/Media/image-sizes";
import { MediaFallback } from "@/components/Media/media-fallback";
import { Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import type { Media as MediaDoc } from "@/payload-types";
import type { PublicProfile } from "@/utilities/get-lyovson-profile";
import { getLyovsonVoiceClass } from "@/utilities/lyovson-person";
import {
  lyovsonActivitiesRoute,
  lyovsonBioRoute,
  lyovsonContactRoute,
  lyovsonPostsRoute,
} from "@/utilities/routes";
import { getKnownLyovsonContactEmail } from "@/utilities/site-config";
import { SOCIAL_ICON_MAP } from "@/utilities/social-icons";

const MAX_SOCIAL_LINKS = 3;

interface Props {
  className?: string;
  user?: PublicProfile;
}

export const GridCardUser = ({ user, className }: Props) => {
  // Extract avatar data with type guard
  const avatarMedia: MediaDoc | null =
    user?.avatar && typeof user.avatar === "object"
      ? (user.avatar as MediaDoc)
      : null;

  const avatarAlt = user?.name || "User avatar";

  const userName = user?.name || "User";
  const userQuote = user?.quote || "";
  // Their own voice sets the name and intro; the rest is the house type.
  const voice = getLyovsonVoiceClass(user?.font);
  const contactEmail = getKnownLyovsonContactEmail(user?.username);
  const socialLinks = (user?.socialLinks ?? [])
    .filter((link) => SOCIAL_ICON_MAP[link.platform])
    .slice(0, MAX_SOCIAL_LINKS);

  return (
    <ViewTransition
      default="none"
      enter="vt-enter"
      exit="vt-exit"
      key={user?.id ?? "unknown"}
      name={`author-profile-${user?.id ?? "unknown"}`}
      share="vt-anchor"
      update="vt-anchor"
    >
      <GridCard className={className} crest={true} slot="hero">
        <GridCardSection className={GRID_HERO_PANELS.media} flush={true}>
          {avatarMedia ? (
            <Media
              alt={avatarAlt}
              className="media-frame flex h-full items-center justify-center"
              frame={MEDIA_FRAMES.hero}
              priority={true}
              resource={avatarMedia}
              size={CARD_FULL_IMAGE_SIZE}
            />
          ) : (
            <MediaFallback icon={UserRound} label="Portrait" />
          )}
        </GridCardSection>

        <GridCardSection
          className={cn(
            "g3:col-start-4 g3:col-end-7 g3:row-start-1 col-start-1 col-end-4 row-start-4 flex h-full flex-col items-center justify-center",
            socialLinks.length > 0
              ? "g3:row-end-3 row-end-6"
              : "g3:row-end-4 row-end-7"
          )}
        >
          <div className="mx-auto w-full max-w-3xl space-y-3">
            <h2
              className={cn(
                "tone-heading type-display text-center text-balance",
                voice
              )}
            >
              {userName}
            </h2>
            {userQuote ? (
              <>
                <Lozenge className="ornament-gilt mx-auto block" size={6} />
                <p
                  className={cn(
                    // Balanced, so a trailing emoji never ends alone.
                    "tone-muted text-center text-base leading-relaxed text-balance",
                    voice
                  )}
                >
                  {userQuote}
                </p>
              </>
            ) : null}
            {contactEmail ? (
              <div className="flex justify-center pt-1">
                <a
                  className="ui-meta-link type-eyebrow inline-flex items-center gap-1.5"
                  href={`mailto:${contactEmail}`}
                >
                  <Mail aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{contactEmail}</span>
                </a>
              </div>
            ) : null}
            {user?.username ? (
              <div className="hero-footer w-full pt-3">
                <ActiveLinkLine
                  label={`${userName}'s pages`}
                  links={[
                    { href: lyovsonBioRoute(user.username), text: "Bio" },
                    { href: lyovsonPostsRoute(user.username), text: "Posts" },
                    {
                      href: lyovsonActivitiesRoute(user.username),
                      text: "Activities",
                    },
                    {
                      href: lyovsonContactRoute(user.username),
                      text: "Contact",
                    },
                  ]}
                />
              </div>
            ) : null}
          </div>
        </GridCardSection>

        {socialLinks.length > 0 ? (
          // One row under the name, its tiles shared out evenly between
          // however many links there are.
          <div className="g3:col-start-4 g3:col-end-7 g3:row-start-3 g3:row-end-4 col-start-1 col-end-4 row-start-6 row-end-7 grid auto-cols-fr grid-flow-col gap-(--grid-section-gap)">
            {socialLinks.map((link) => {
              const { icon: IconComponent, label } =
                SOCIAL_ICON_MAP[link.platform];

              return (
                <GridCardNavItem
                  className="ui-interactive"
                  key={link.url}
                  variant="static"
                >
                  <a
                    aria-label={`${userName} on ${label}`}
                    className="group tone-heading flex h-full w-full flex-col items-center justify-center gap-2"
                    href={link.url}
                    rel="noopener"
                    target="_blank"
                  >
                    <IconComponent className="text-current" size={24} />
                    <span className="ui-drawn-title text-sm">{label}</span>
                  </a>
                </GridCardNavItem>
              );
            })}
          </div>
        ) : null}
      </GridCard>
    </ViewTransition>
  );
};
