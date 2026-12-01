import { Mail } from "lucide-react";
import Image from "next/image";
import { ViewTransition } from "react";
import { GridCard } from "@/components/grid/card";
import { GridCardNavItem } from "@/components/grid/card/nav/grid-card-nav-item";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_HERO_PANELS } from "@/components/grid/layout";
import { Lozenge } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import type { Media } from "@/payload-types";
import type { PublicProfile } from "@/utilities/get-lyovson-profile";
import { getLyovsonVoiceClass } from "@/utilities/lyovson-person";
import { getKnownLyovsonContactEmail } from "@/utilities/site-config";
import { SOCIAL_ICON_MAP } from "@/utilities/social-icons";

const MAX_SOCIAL_LINKS = 3;

interface Props {
  className?: string;
  user?: PublicProfile;
}

interface AvatarData {
  alt: string;
  url: string;
}

export const GridCardUser = ({ user, className }: Props) => {
  // Extract avatar data with type guard
  const avatarMedia: Media | null =
    user?.avatar && typeof user.avatar === "object"
      ? (user.avatar as Media)
      : null;

  const avatarData: AvatarData = {
    url: avatarMedia?.url || "/placeholder-avatar.png",
    alt: user?.name || "User avatar",
  };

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
          <div className="media-frame h-full">
            <Image
              alt={avatarData.alt}
              height={400}
              priority={true}
              src={avatarData.url}
              width={400}
            />
          </div>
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
                    "tone-muted text-center text-base leading-relaxed",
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
