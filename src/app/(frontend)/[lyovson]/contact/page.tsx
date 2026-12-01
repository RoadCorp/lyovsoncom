import { Mail } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import { GridCard, GridCardSection } from "@/components/grid";
import { Lozenge } from "@/components/ornaments";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import { buttonVariants } from "@/components/ui/button";
import { getLyovsonProfile } from "@/utilities/get-lyovson-profile";
import { getLyovsonContactEmail } from "@/utilities/site-config";
import { SOCIAL_ICON_MAP } from "@/utilities/social-icons";
import {
  buildLyovsonMetadata,
  buildLyovsonNotFoundMetadata,
} from "../_utilities/metadata";

export const prefetch = "partial";

interface PageProps {
  params: Promise<{ lyovson: string }>;
}

const MAX_CONTACT_LINKS = 3;

async function PageContent({ params }: PageProps) {
  const { lyovson: username } = await params;
  const user = await getLyovsonProfile(username);

  if (!user) {
    return notFound();
  }

  const contactEmail = getLyovsonContactEmail(user.username || username);
  const contactLinks = (user.socialLinks || []).slice(0, MAX_CONTACT_LINKS);

  return (
    <>
      <h1 className="sr-only">{user.name} contact</h1>

      <GridCard interactive={false} slot="cardBelowHero">
        <GridCardSection className="col-span-3 row-span-1 flex items-center justify-center p-5">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <h2 className="tone-heading text-lg">Contact {user.name}</h2>
            <Lozenge className="ornament-gilt mx-auto block" size={6} />
            <p className="tone-muted text-sm">
              Reach out via public channels below.
            </p>
          </div>
        </GridCardSection>

        <GridCardSection className="col-span-3 row-span-2 p-4">
          <ul className="flex h-full flex-col justify-center gap-2">
            <li>
              <Link
                className={buttonVariants({
                  variant: "raised",
                  size: "row",
                  className: "w-full font-normal",
                })}
                href={`mailto:${contactEmail}`}
              >
                <Mail aria-hidden="true" className="h-5 w-5" />
                <span>{contactEmail}</span>
              </Link>
            </li>

            {contactLinks.map((link) => {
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
                    <Icon aria-hidden="true" className="h-5 w-5" />
                    <span>{iconConfig.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </GridCardSection>
      </GridCard>
    </>
  );
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { lyovson: username } = await params;
  const user = await getLyovsonProfile(username);

  if (!user) {
    return buildLyovsonNotFoundMetadata();
  }

  const name = user.name || username;
  const title = `${name} Contact`;
  const description = `Public contact links for ${name}.`;

  return buildLyovsonMetadata({
    title,
    description,
    canonicalPath: `/${username}/contact`,
  });
}

export default function Page(props: PageProps) {
  return (
    <PublicPageBoundary>
      <PageContent {...props} />
    </PublicPageBoundary>
  );
}
