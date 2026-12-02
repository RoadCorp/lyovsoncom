import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import {
  GridCard,
  GridCardArchiveTitle,
  GridCardSection,
} from "@/components/grid";
import { Lozenge } from "@/components/ornaments";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import { getLyovsonProfile } from "@/utilities/get-lyovson-profile";
import { lyovsonRoute } from "@/utilities/routes";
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
const WWW_PREFIX = /^www\./u;
const TRAILING_SLASH = /\/$/u;

/** "x.com/rafalyovson" from a profile URL, as an address is written. */
function linkAddress(url: string) {
  try {
    const { hostname, pathname } = new URL(url);
    return `${hostname.replace(WWW_PREFIX, "")}${pathname.replace(TRAILING_SLASH, "")}`;
  } catch {
    return url;
  }
}

async function PageContent({ params }: PageProps) {
  const { lyovson: username } = await params;
  const user = await getLyovsonProfile(username);

  if (!user) {
    return notFound();
  }

  const name = user.name || username;
  const contactEmail = getLyovsonContactEmail(user.username || username);
  const addresses = [
    { href: `mailto:${contactEmail}`, term: "Email", value: contactEmail },
    ...(user.socialLinks || [])
      .filter((link) => SOCIAL_ICON_MAP[link.platform])
      .slice(0, MAX_CONTACT_LINKS)
      .map((link) => ({
        href: link.url,
        term: SOCIAL_ICON_MAP[link.platform].label,
        value: linkAddress(link.url),
      })),
  ];

  return (
    <>
      <GridCardArchiveTitle
        description="By email, or on the public channels below."
        eyebrow={name}
        eyebrowHref={lyovsonRoute(username)}
        slot="profilePlate"
        title={
          <>
            <span className="sr-only">{name} </span>Contact
          </>
        }
      />

      <GridCard interactive={false} slot="profileBody" variant="content">
        <GridCardSection className="surface-rail-panel g2:min-h-(--grid-card-1x1) flex items-center justify-center">
          <dl className="colophon">
            {addresses.map(({ href, term, value }, index) => (
              <div className="colophon-entry" key={href}>
                {index > 0 ? (
                  <Lozenge
                    className="ornament-gilt mx-auto mb-2.5 block"
                    size={6}
                  />
                ) : null}
                <dt className="card-eyebrow type-eyebrow">{term}</dt>
                <dd className="colophon-value">
                  {href.startsWith("mailto:") ? (
                    <a className="content-link" href={href}>
                      {value}
                    </a>
                  ) : (
                    <a
                      aria-label={`${name} on ${term} (opens in a new tab)`}
                      className="content-link"
                      href={href}
                      rel="noopener"
                      target="_blank"
                    >
                      {value}
                    </a>
                  )}
                </dd>
              </div>
            ))}
          </dl>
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
    <PublicPageBoundary skeleton="profile">
      <PageContent {...props} />
    </PublicPageBoundary>
  );
}
