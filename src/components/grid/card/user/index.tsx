import { Mail } from "lucide-react";
import Image from "next/image";
import { ViewTransition } from "react";
import { GridCard } from "@/components/grid/card";
import { GridCardNavItem } from "@/components/grid/card/nav/grid-card-nav-item";
import { GridCardSection } from "@/components/grid/card/section";
import { GRID_HERO_PANELS } from "@/components/grid/layout";
import { CornerKnots, FleuronRule } from "@/components/ornaments";
import { cn } from "@/lib/utils";
import type { Media } from "@/payload-types";
import type { PublicProfile } from "@/utilities/get-lyovson-profile";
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
  const contactEmail = getKnownLyovsonContactEmail(user?.username);
  const socialLinks = user?.socialLinks?.slice(0, MAX_SOCIAL_LINKS) || [];

  const gridPositions = [
    "col-start-1 col-end-2 row-start-6 row-end-7 g3:col-start-4 g3:col-end-5 g3:row-start-3 g3:row-end-4",
    "col-start-2 col-end-3 row-start-6 row-end-7 g3:col-start-5 g3:col-end-6 g3:row-start-3 g3:row-end-4",
    "col-start-3 col-end-4 row-start-6 row-end-7 g3:col-start-6 g3:col-end-7 g3:row-start-3 g3:row-end-4",
  ];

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
      <GridCard className={className} slot="hero">
        <GridCardSection className={GRID_HERO_PANELS.media}>
          <Image
            alt={avatarData.alt}
            className="h-full w-full rounded-md object-cover"
            height={400}
            priority={true}
            src={avatarData.url}
            width={400}
          />
        </GridCardSection>

        <GridCardSection
          className={cn(
            "col-start-1 col-end-4 row-start-4 row-end-6 flex h-full flex-col items-center justify-center px-6 py-5 md:px-8 md:py-6",
            "g3:col-start-4 g3:col-end-7 g3:row-start-1 g3:row-end-3"
          )}
        >
          <CornerKnots inset="sm" variant="triquetra" />
          <div className="relative z-1 mx-auto w-full max-w-3xl space-y-3">
            <h2
              className={
                "tone-heading text-center text-2xl font-bold md:text-3xl lg:text-4xl"
              }
            >
              {userName}
            </h2>
            {userQuote ? (
              <>
                <FleuronRule className="max-w-36" variant="knot" />
                <p
                  className={"tone-muted text-center text-base leading-relaxed"}
                >
                  {userQuote}
                </p>
              </>
            ) : null}
            {contactEmail ? (
              <div className="flex justify-center pt-1">
                <a
                  className="ui-meta-link ui-focus-ring type-eyebrow inline-flex items-center gap-1.5"
                  href={`mailto:${contactEmail}`}
                >
                  <Mail aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{contactEmail}</span>
                </a>
              </div>
            ) : null}
          </div>
        </GridCardSection>

        {socialLinks.map((link, index) => {
          const iconConfig = SOCIAL_ICON_MAP[link.platform];
          if (!iconConfig) {
            return null;
          }

          const IconComponent = iconConfig.icon;

          return (
            <GridCardNavItem
              className={cn(gridPositions[index])}
              key={link.url}
              variant="static"
            >
              <a
                aria-label={`${userName} on ${iconConfig.label}`}
                className="ui-focus-ring ui-hover-dim tone-heading flex flex-col items-center justify-center gap-2"
                href={link.url}
                rel="noopener"
                target="_blank"
              >
                <IconComponent className="text-current" size={24} />
                <span className="text-sm">{iconConfig.label}</span>
              </a>
            </GridCardNavItem>
          );
        })}
      </GridCard>
    </ViewTransition>
  );
};
