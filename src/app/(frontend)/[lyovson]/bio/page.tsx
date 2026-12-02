import { notFound } from "next/navigation";
import type { Metadata } from "next/types";
import {
  GridCard,
  GridCardArchiveTitle,
  GridCardEmptyState,
  GridCardSection,
} from "@/components/grid";
import { JsonLd } from "@/components/json-ld";
import { Finis } from "@/components/ornaments";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import RichText from "@/components/RichText";
import { cn } from "@/lib/utils";
import {
  generatePersonSchema,
  generateProfilePageSchema,
} from "@/utilities/generate-json-ld";
import { getLyovsonProfile } from "@/utilities/get-lyovson-profile";
import {
  getLyovsonDisplayName,
  getLyovsonFirstName,
  getLyovsonPersonInput,
  getLyovsonVoiceClass,
} from "@/utilities/lyovson-person";
import { absoluteUrl, lyovsonRoute } from "@/utilities/routes";
import {
  buildLyovsonMetadata,
  buildLyovsonNotFoundMetadata,
} from "../_utilities/metadata";

export const prefetch = "partial";

interface PageProps {
  params: Promise<{ lyovson: string }>;
}

async function PageContent({ params }: PageProps) {
  const { lyovson: username } = await params;
  const user = await getLyovsonProfile(username);

  if (!user) {
    return notFound();
  }

  const displayName = getLyovsonDisplayName(user, username);
  const personInput = getLyovsonPersonInput(user);
  const personSchema = personInput ? generatePersonSchema(personInput) : null;
  const profilePageSchema = personSchema
    ? generateProfilePageSchema({
        person: personSchema,
        description: user.quote || undefined,
        url: absoluteUrl(`/${user.username}/bio`),
      })
    : null;

  const voice = getLyovsonVoiceClass(user.font);
  const firstName = getLyovsonFirstName(displayName) || displayName;

  return (
    <>
      {personSchema && profilePageSchema ? (
        <JsonLd data={[personSchema, profilePageSchema]} />
      ) : null}

      <GridCardArchiveTitle
        eyebrow={displayName}
        eyebrowHref={lyovsonRoute(username)}
        slot="profilePlate"
        title={
          <>
            <span className="sr-only">{displayName} </span>Bio
          </>
        }
      />

      {user.bio ? (
        <GridCard interactive={false} slot="profileBody" variant="content">
          {/* The bio is in its author's own voice. */}
          <GridCardSection
            className={cn("[container-type:inline-size]", voice)}
          >
            <RichText
              content={user.bio}
              enableGutter={false}
              enableProse={true}
            />
            <Finis />
          </GridCardSection>
        </GridCard>
      ) : (
        <GridCardEmptyState
          className="g2:min-h-(--grid-card-1x1)"
          description={`${firstName} is still writing this page. Until then, the posts and activities speak for themselves.`}
          slot="profileBody"
          title="Bio Coming Soon"
          titleClassName={voice}
          variant="content"
        />
      )}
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

  const name = getLyovsonDisplayName(user, username);
  const description = user.quote || `Read ${name}'s biography.`;
  const title = `${name} Bio`;

  return buildLyovsonMetadata({
    title,
    description,
    canonicalPath: `/${username}/bio`,
    openGraphType: "profile",
    profile: {
      firstName: getLyovsonFirstName(name),
      lastName: name.split(" ").slice(1).join(" ") || undefined,
      username,
    },
  });
}

export default function Page(props: PageProps) {
  return (
    <PublicPageBoundary skeleton="profile">
      <PageContent {...props} />
    </PublicPageBoundary>
  );
}
