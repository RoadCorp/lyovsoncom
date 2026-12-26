import type { Metadata } from "next/types";
import {
  GridCard,
  GridCardArchiveTitle,
  GridCardReferenceGroup,
  GridCardSection,
} from "@/components/grid";
import { JsonLd } from "@/components/json-ld";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import type { Reference } from "@/payload-types";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "@/utilities/generate-json-ld";
import { getReferencesDirectory } from "@/utilities/get-reference";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import type { ReferenceType } from "@/utilities/reference-taxonomy";
import {
  getReferenceMeta,
  REFERENCE_TYPES,
} from "@/utilities/reference-taxonomy";
import {
  absoluteUrl,
  activitiesRoute,
  homeRoute,
  referencesRoute,
} from "@/utilities/routes";
import {
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

export const prefetch = "partial";

const ENTITY_ORDER: readonly ReferenceType[] = [
  "person",
  "organization",
  "series",
  "software",
];

function groupReferences(references: Reference[]) {
  const byType = new Map<ReferenceType, Reference[]>();
  for (const reference of references) {
    const existing = byType.get(reference.type) ?? [];
    existing.push(reference);
    byType.set(reference.type, existing);
  }

  // Entity hubs first (people, clubs/organizations, series, software),
  // followed by works sorted by count descending.
  const entityGroups = ENTITY_ORDER.flatMap((type) => {
    const docs = byType.get(type);
    return docs && docs.length > 0 ? [{ docs, type }] : [];
  });
  const entitySet = new Set<ReferenceType>(ENTITY_ORDER);
  const workGroups = REFERENCE_TYPES.filter(
    (type) => !entitySet.has(type) && (byType.get(type)?.length ?? 0) > 0
  )
    .map((type) => ({ docs: byType.get(type) ?? [], type }))
    .sort((a, b) => b.docs.length - a.docs.length);

  return [...entityGroups, ...workGroups];
}

async function ReferencesDirectoryContent() {
  const references = await getReferencesDirectory();
  const groups = groupReferences(references);

  const collectionPageSchema = generateCollectionPageSchema({
    name: "References",
    description:
      "Every person, organization, club, series, software tool, book, film, show, game, and match in the Lyóvson archive.",
    url: absoluteUrl(referencesRoute()),
    itemCount: references.length,
  });
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: absoluteUrl(homeRoute()) },
    { name: "Activities", url: absoluteUrl(activitiesRoute()) },
    { name: "References" },
  ]);

  return (
    <>
      <JsonLd data={collectionPageSchema} />
      <JsonLd data={breadcrumbSchema} />

      <GridCardArchiveTitle
        back={{ href: activitiesRoute(), label: "Activities" }}
        description="Every person, club, organization, series, tool, book, film, show, game, and match linked across our posts and activity log."
        eyebrow="Directory"
        status={`${references.length} ${references.length === 1 ? "entry" : "entries"}`}
        title="References"
      />

      {groups.length > 1 ? (
        <GridCard
          aria-label="Jump to a kind"
          as="nav"
          className="reference-index"
          frameLabel="Index"
          variant="content"
        >
          <GridCardSection className="surface-rail-panel flex flex-col justify-center">
            <div className="reference-index-links">
              {groups.map(({ docs, type }) => {
                const meta = getReferenceMeta(type);
                return (
                  <a
                    className="surface-row ui-interactive group relative flex items-center justify-between gap-1.5 px-2.5 py-2"
                    href={`#kind-${meta.slug}`}
                    key={type}
                  >
                    <span
                      className="type-eyebrow font-semibold"
                      data-reference-tone={meta.tone}
                    >
                      {meta.pluralLabel}
                    </span>
                    <span className="tone-heading font-mono text-xs font-semibold tabular-nums">
                      {docs.length}
                    </span>
                    <span
                      aria-hidden="true"
                      className="activity-spine"
                      data-reference-tone={meta.tone}
                    />
                  </a>
                );
              })}
            </div>
          </GridCardSection>
        </GridCard>
      ) : null}

      {groups.map(({ docs, type }) => (
        <GridCardReferenceGroup
          key={type}
          meta={getReferenceMeta(type)}
          references={docs}
        />
      ))}
    </>
  );
}

export default function ReferencesPage() {
  return (
    <PublicPageBoundary skeleton="directory">
      <ReferencesDirectoryContent />
    </PublicPageBoundary>
  );
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "References",
    description:
      "Browse every person, organization, club, series, tool, book, film, show, game, and match in the Lyóvson archive.",
    canonicalPath: referencesRoute(),
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow: "Directory",
        title: "References",
        meta: "People · Organizations · Series · Works",
      }),
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      alt: "References",
    },
  }),
};
