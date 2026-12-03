import type { Route } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next/types";
import type { ReactNode } from "react";
import { ActivitiesArchive } from "@/components/ActivitiesArchive";
import {
  GridCardActivityLedger,
  GridCardArchiveTitle,
  GridCardEmptyState,
} from "@/components/grid";
import { JsonLd } from "@/components/json-ld";
import { Pagination } from "@/components/Pagination";
import type { Activity } from "@/payload-types";
import {
  ACTIVITIES_PER_PAGE,
  getPaginatedStaticParams,
  LYOVSON_ITEMS_PER_PAGE,
  MAX_INDEXED_PAGE,
  parsePageNumber,
} from "@/utilities/archive";
import { ensureStaticParams } from "@/utilities/ensure-static-params";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
} from "@/utilities/generate-json-ld";
import {
  getActivitiesByKind,
  getActivitiesByYear,
  getActivityKindCounts,
  getActivityYearCounts,
  getLyovsonActivitiesByKind,
  getLyovsonActivityKindCounts,
} from "@/utilities/get-activity";
import { getLyovsonProfile } from "@/utilities/get-lyovson-profile";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import { buildPaginatedArchiveMetadata } from "@/utilities/paginated-archive";
import {
  ACTIVITY_KIND_TYPES,
  getReferenceKindSlug,
  getReferenceMeta,
  referenceTypeFromSlug,
} from "@/utilities/reference-taxonomy";
import {
  absoluteUrl,
  activitiesKindPageRoute,
  activitiesKindRoute,
  activitiesRoute,
  activitiesYearPageRoute,
  activitiesYearRoute,
  activityUrl,
  homeRoute,
  lyovsonActivitiesKindPageRoute,
  lyovsonActivitiesKindRoute,
  lyovsonActivitiesRoute,
  lyovsonRoute,
  PRIMARY_LYOVSONS,
} from "@/utilities/routes";
import {
  buildNotFoundMetadata,
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";

function parseValidatedPage<T extends string>(
  rawPageNumber: string | undefined,
  firstPageRoute: Route<T>
): number {
  if (rawPageNumber === undefined) {
    return 1;
  }
  const pageNumber = parsePageNumber(rawPageNumber);
  if (pageNumber === null) {
    notFound();
  }
  if (pageNumber === 1) {
    redirect(firstPageRoute);
  }
  return pageNumber;
}

const YEAR_PATTERN = /^\d{4}$/u;

function parseYear(rawYear: string): number | null {
  if (!YEAR_PATTERN.test(rawYear)) {
    return null;
  }
  const year = Number.parseInt(rawYear, 10);
  return year >= 2000 && year <= 2100 ? year : null;
}

function toActivitySchemaItems(activities: Activity[]) {
  return activities
    .map((activity) => {
      const url = activityUrl(activity);
      return url ? { url } : null;
    })
    .filter((item): item is { url: string } => item !== null);
}

function KindArchiveShell({
  archive,
  breadcrumbs,
  canonicalPath,
  description,
  getPageHref,
  heading,
  itemCount,
  items,
  ledger,
  page,
  plate,
  totalPages,
}: {
  archive: ReactNode;
  breadcrumbs: { name: string; url?: string }[];
  canonicalPath: string;
  description: string;
  getPageHref: (pageNumber: number) => string;
  heading: string;
  itemCount: number;
  items: { url: string }[];
  ledger: ReactNode;
  page?: number;
  plate?: { eyebrow: string; status: string; title: string };
  totalPages: number;
}) {
  const collectionPageSchema = generateCollectionPageSchema({
    name: heading,
    description,
    url: absoluteUrl(canonicalPath),
    itemCount,
    items,
  });
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbs);

  return (
    <>
      <JsonLd data={collectionPageSchema} />
      <JsonLd data={breadcrumbSchema} />
      {plate ? (
        <GridCardArchiveTitle
          eyebrow={plate.eyebrow}
          status={plate.status}
          title={plate.title}
        />
      ) : (
        <h1 className="sr-only">{heading}</h1>
      )}
      {ledger}
      {archive}
      {totalPages > 1 && page ? (
        <Pagination
          getPageHref={getPageHref}
          itemLabel={itemCount === 1 ? "entry" : "entries"}
          page={page}
          totalItems={itemCount}
          totalPages={totalPages}
        />
      ) : null}
    </>
  );
}

/* ── Global Activities by Reference Kind ───────────────────────────────────── */

export async function renderActivityKindArchive({
  kindSlug,
  rawPageNumber,
}: {
  kindSlug: string;
  rawPageNumber?: string;
}) {
  const kind = referenceTypeFromSlug(kindSlug);
  if (!kind) {
    return notFound();
  }

  const pageNumber = parseValidatedPage(
    rawPageNumber,
    activitiesKindRoute(kindSlug)
  );
  const [response, kindCounts, years] = await Promise.all([
    getActivitiesByKind(kind, pageNumber, ACTIVITIES_PER_PAGE),
    getActivityKindCounts(),
    getActivityYearCounts(),
  ]);

  const { docs, page, totalDocs, totalPages } = response;
  if (pageNumber > 1 && (docs.length === 0 || pageNumber > totalPages)) {
    return notFound();
  }

  const meta = getReferenceMeta(kind);
  const isPaginated = pageNumber > 1;
  const heading = isPaginated
    ? `${meta.pluralLabel} — Page ${pageNumber}`
    : meta.pluralLabel;
  const description = isPaginated
    ? `${meta.pluralLabel} logged by the Lyóvson family — Page ${pageNumber}.`
    : `${meta.pluralLabel} logged by the Lyóvson family.`;
  const canonicalPath = isPaginated
    ? activitiesKindPageRoute(kindSlug, pageNumber)
    : activitiesKindRoute(kindSlug);
  const breadcrumbs = isPaginated
    ? [
        { name: "Home", url: absoluteUrl(homeRoute()) },
        { name: "Activities", url: absoluteUrl(activitiesRoute()) },
        {
          name: meta.pluralLabel,
          url: absoluteUrl(activitiesKindRoute(kindSlug)),
        },
        { name: `Page ${pageNumber}` },
      ]
    : [
        { name: "Home", url: absoluteUrl(homeRoute()) },
        { name: "Activities", url: absoluteUrl(activitiesRoute()) },
        { name: meta.pluralLabel },
      ];

  return (
    <KindArchiveShell
      archive={
        docs.length > 0 ? (
          <ActivitiesArchive activities={docs} lead={true} />
        ) : (
          <GridCardEmptyState
            description={`No ${meta.pluralLabel.toLowerCase()} have been logged yet.`}
            title={`No ${meta.pluralLabel} Yet`}
          />
        )
      }
      breadcrumbs={breadcrumbs}
      canonicalPath={canonicalPath}
      description={description}
      getPageHref={(nextPage) => activitiesKindPageRoute(kindSlug, nextPage)}
      heading={heading}
      itemCount={totalDocs}
      items={toActivitySchemaItems(docs)}
      ledger={
        <GridCardActivityLedger
          activeKind={kind}
          kindCounts={kindCounts}
          years={years}
        />
      }
      page={page}
      plate={{
        eyebrow: "Activities",
        status: isPaginated
          ? `Page ${pageNumber} of ${totalPages}`
          : `${totalDocs} ${totalDocs === 1 ? "entry" : "entries"}`,
        title: meta.pluralLabel,
      }}
      totalPages={totalPages}
    />
  );
}

export async function getActivityKindMetadata({
  kindSlug,
  rawPageNumber,
}: {
  kindSlug: string;
  rawPageNumber?: string;
}): Promise<Metadata> {
  const kind = referenceTypeFromSlug(kindSlug);
  if (!kind) {
    return buildNotFoundMetadata({
      title: "Activity Category Not Found",
      description: "The requested activity category could not be found.",
    });
  }
  const meta = getReferenceMeta(kind);

  if (rawPageNumber === undefined) {
    const counts = await getActivityKindCounts();
    return buildSeoMetadata({
      title: `${meta.pluralLabel} — Activities`,
      description: `Browse ${meta.pluralLabel.toLowerCase()} logged by the Lyóvson family.`,
      canonicalPath: activitiesKindRoute(kindSlug),
      image: {
        url: buildDynamicOgImageUrl({
          eyebrow: "Ledger",
          title: meta.pluralLabel,
          meta: "Lyóvson Family Archive",
        }),
        width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
        height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
        alt: meta.pluralLabel,
      },
      ...(counts[kind] ? {} : { robots: { index: false, follow: true } }),
    });
  }

  const pageNumber = parsePageNumber(rawPageNumber);
  if (!(pageNumber !== null && pageNumber > 1)) {
    return buildNotFoundMetadata({
      title: "Page Not Found",
      description: "The requested activity page could not be found.",
    });
  }

  const response = await getActivitiesByKind(
    kind,
    pageNumber,
    ACTIVITIES_PER_PAGE
  );
  if (response.docs.length === 0 || pageNumber > response.totalPages) {
    return buildNotFoundMetadata({
      title: "Page Not Found",
      description: "The requested activity page could not be found.",
    });
  }

  return buildPaginatedArchiveMetadata({
    title: `${meta.pluralLabel} — Page ${pageNumber}`,
    description: `Browse ${meta.pluralLabel.toLowerCase()} logged by the Lyóvson family — Page ${pageNumber}.`,
    canonicalPath: activitiesKindPageRoute(kindSlug, pageNumber),
    pageNumber,
  });
}

export async function getActivityKindPaginatedStaticParams() {
  "use cache";
  cacheTag("activities");
  cacheTag("references");
  cacheLife("static");

  const counts = await getActivityKindCounts();
  const params = ACTIVITY_KIND_TYPES.flatMap((kind) =>
    getPaginatedStaticParams(counts[kind] ?? 0, ACTIVITIES_PER_PAGE).map(
      (pageNumber) => ({
        kind: getReferenceKindSlug(kind),
        pageNumber,
      })
    )
  );

  return ensureStaticParams(params, {
    kind: "books",
    pageNumber: "__placeholder__",
  });
}

/* ── Lyovson Activities by Reference Kind ──────────────────────────────────── */

export async function renderLyovsonActivityKindArchive({
  kindSlug,
  rawPageNumber,
  username,
}: {
  kindSlug: string;
  rawPageNumber?: string;
  username: string;
}) {
  const kind = referenceTypeFromSlug(kindSlug);
  if (!kind) {
    return notFound();
  }

  const pageNumber = parseValidatedPage(
    rawPageNumber,
    lyovsonActivitiesKindRoute(username, kindSlug)
  );
  const [user, response, kindCounts] = await Promise.all([
    getLyovsonProfile(username),
    getLyovsonActivitiesByKind(
      username,
      kind,
      pageNumber,
      LYOVSON_ITEMS_PER_PAGE
    ),
    getLyovsonActivityKindCounts(username),
  ]);

  if (!(user && response && kindCounts)) {
    return notFound();
  }

  const { docs, page, totalDocs, totalPages } = response;
  if (pageNumber > 1 && (docs.length === 0 || pageNumber > totalPages)) {
    return notFound();
  }

  const meta = getReferenceMeta(kind);
  const isPaginated = pageNumber > 1;
  const heading = isPaginated
    ? `${user.name} — ${meta.pluralLabel} (Page ${pageNumber})`
    : `${user.name} — ${meta.pluralLabel}`;
  const description = isPaginated
    ? `${meta.pluralLabel} logged by ${user.name} — Page ${pageNumber}.`
    : `${meta.pluralLabel} logged by ${user.name}.`;
  const canonicalPath = isPaginated
    ? lyovsonActivitiesKindPageRoute(username, kindSlug, pageNumber)
    : lyovsonActivitiesKindRoute(username, kindSlug);
  const breadcrumbs = isPaginated
    ? [
        { name: "Home", url: absoluteUrl(homeRoute()) },
        { name: user.name, url: absoluteUrl(lyovsonRoute(username)) },
        {
          name: "Activities",
          url: absoluteUrl(lyovsonActivitiesRoute(username)),
        },
        {
          name: meta.pluralLabel,
          url: absoluteUrl(lyovsonActivitiesKindRoute(username, kindSlug)),
        },
        { name: `Page ${pageNumber}` },
      ]
    : [
        { name: "Home", url: absoluteUrl(homeRoute()) },
        { name: user.name, url: absoluteUrl(lyovsonRoute(username)) },
        {
          name: "Activities",
          url: absoluteUrl(lyovsonActivitiesRoute(username)),
        },
        { name: meta.pluralLabel },
      ];

  return (
    <KindArchiveShell
      archive={
        docs.length > 0 ? (
          <ActivitiesArchive activities={docs} />
        ) : (
          <GridCardEmptyState
            description={`No ${meta.pluralLabel.toLowerCase()} logged for ${user.name} yet.`}
            title={`No ${meta.pluralLabel} Yet`}
          />
        )
      }
      breadcrumbs={breadcrumbs}
      canonicalPath={canonicalPath}
      description={description}
      getPageHref={(nextPage) =>
        lyovsonActivitiesKindPageRoute(username, kindSlug, nextPage)
      }
      heading={heading}
      itemCount={totalDocs}
      items={toActivitySchemaItems(docs)}
      ledger={
        <GridCardActivityLedger
          activeKind={kind}
          baseHref={lyovsonActivitiesRoute(username)}
          getKindHref={(nextKindSlug) =>
            lyovsonActivitiesKindRoute(username, nextKindSlug)
          }
          kindCounts={kindCounts}
          showDirectoryLink={false}
        />
      }
      page={page}
      totalPages={totalPages}
    />
  );
}

export async function getLyovsonActivityKindMetadata({
  buildMetadata,
  buildNotFound,
  kindSlug,
  rawPageNumber,
  username,
}: {
  buildMetadata: (args: {
    canonicalPath: string;
    description: string;
    nextPath?: string;
    prevPath?: string;
    robots?: Metadata["robots"];
    title: string;
  }) => Metadata;
  buildNotFound: () => Metadata;
  kindSlug: string;
  rawPageNumber?: string;
  username: string;
}): Promise<Metadata> {
  const kind = referenceTypeFromSlug(kindSlug);
  if (!kind) {
    return buildNotFound();
  }
  const meta = getReferenceMeta(kind);

  if (rawPageNumber === undefined) {
    const [user, counts] = await Promise.all([
      getLyovsonProfile(username),
      getLyovsonActivityKindCounts(username),
    ]);
    if (!user) {
      return buildNotFound();
    }
    const name = user.name || username;
    return buildMetadata({
      title: `${name} — ${meta.pluralLabel}`,
      description: `Browse ${meta.pluralLabel.toLowerCase()} logged by ${name}.`,
      canonicalPath: lyovsonActivitiesKindRoute(username, kindSlug),
      ...(counts?.[kind] ? {} : { robots: { index: false, follow: true } }),
    });
  }

  const pageNumber = parsePageNumber(rawPageNumber);
  if (!(pageNumber !== null && pageNumber > 1)) {
    return buildNotFound();
  }

  const [user, response] = await Promise.all([
    getLyovsonProfile(username),
    getLyovsonActivitiesByKind(
      username,
      kind,
      pageNumber,
      LYOVSON_ITEMS_PER_PAGE
    ),
  ]);
  if (!(user && response) || response.docs.length === 0) {
    return buildNotFound();
  }

  const name = user.name || username;
  return buildMetadata({
    title: `${name} — ${meta.pluralLabel} (Page ${pageNumber})`,
    description: `Browse ${meta.pluralLabel.toLowerCase()} logged by ${name} — Page ${pageNumber}.`,
    canonicalPath: lyovsonActivitiesKindPageRoute(
      username,
      kindSlug,
      pageNumber
    ),
    prevPath: lyovsonActivitiesKindPageRoute(
      username,
      kindSlug,
      pageNumber - 1
    ),
    nextPath:
      pageNumber < response.totalPages
        ? lyovsonActivitiesKindPageRoute(username, kindSlug, pageNumber + 1)
        : undefined,
    robots:
      pageNumber > MAX_INDEXED_PAGE
        ? { index: false, follow: true }
        : undefined,
  });
}

export async function getLyovsonActivityKindPaginatedStaticParams() {
  "use cache";
  cacheTag("activities");
  cacheTag("references");
  cacheTag("lyovsons");
  cacheLife("static");

  const results = await Promise.all(
    PRIMARY_LYOVSONS.map(async (lyovson) => ({
      counts: await getLyovsonActivityKindCounts(lyovson),
      lyovson,
    }))
  );

  const params = results.flatMap(({ counts, lyovson }) => {
    if (!counts) {
      return [];
    }
    return ACTIVITY_KIND_TYPES.flatMap((kind) =>
      getPaginatedStaticParams(counts[kind] ?? 0, LYOVSON_ITEMS_PER_PAGE).map(
        (pageNumber) => ({
          kind: getReferenceKindSlug(kind),
          lyovson,
          pageNumber,
        })
      )
    );
  });

  return ensureStaticParams(params, {
    kind: "books",
    lyovson: PRIMARY_LYOVSONS[0],
    pageNumber: "__placeholder__",
  });
}

/* ── Global Activities by Year ─────────────────────────────────────────────── */

export async function renderActivityYearArchive({
  rawPageNumber,
  rawYear,
}: {
  rawPageNumber?: string;
  rawYear: string;
}) {
  const year = parseYear(rawYear);
  if (year === null) {
    return notFound();
  }

  const pageNumber = parseValidatedPage(
    rawPageNumber,
    activitiesYearRoute(year)
  );
  const [response, kindCounts, years] = await Promise.all([
    getActivitiesByYear(year, pageNumber, ACTIVITIES_PER_PAGE),
    getActivityKindCounts(),
    getActivityYearCounts(),
  ]);

  const { docs, page, totalDocs, totalPages } = response;
  if (totalDocs === 0 || (pageNumber > 1 && pageNumber > totalPages)) {
    return notFound();
  }

  const isPaginated = pageNumber > 1;
  const heading = isPaginated
    ? `${year} Activities — Page ${pageNumber}`
    : `${year} in Review`;
  const description = isPaginated
    ? `Books, films, shows, games, and matches logged in ${year} — Page ${pageNumber}.`
    : `Every book, film, show, game, and match logged by the Lyóvson family in ${year}.`;
  const canonicalPath = isPaginated
    ? activitiesYearPageRoute(year, pageNumber)
    : activitiesYearRoute(year);
  const breadcrumbs = isPaginated
    ? [
        { name: "Home", url: absoluteUrl(homeRoute()) },
        { name: "Activities", url: absoluteUrl(activitiesRoute()) },
        { name: String(year), url: absoluteUrl(activitiesYearRoute(year)) },
        { name: `Page ${pageNumber}` },
      ]
    : [
        { name: "Home", url: absoluteUrl(homeRoute()) },
        { name: "Activities", url: absoluteUrl(activitiesRoute()) },
        { name: String(year) },
      ];

  return (
    <KindArchiveShell
      archive={<ActivitiesArchive activities={docs} lead={true} />}
      breadcrumbs={breadcrumbs}
      canonicalPath={canonicalPath}
      description={description}
      getPageHref={(nextPage) => activitiesYearPageRoute(year, nextPage)}
      heading={heading}
      itemCount={totalDocs}
      items={toActivitySchemaItems(docs)}
      ledger={
        <GridCardActivityLedger
          activeYear={year}
          kindCounts={kindCounts}
          years={years}
        />
      }
      page={page}
      plate={{
        eyebrow: "Annual Ledger",
        status: isPaginated
          ? `Page ${pageNumber} of ${totalPages}`
          : `${totalDocs} ${totalDocs === 1 ? "entry" : "entries"}`,
        title: `${year} in Review`,
      }}
      totalPages={totalPages}
    />
  );
}

export async function getActivityYearMetadata({
  rawPageNumber,
  rawYear,
}: {
  rawPageNumber?: string;
  rawYear: string;
}): Promise<Metadata> {
  const year = parseYear(rawYear);
  if (year === null) {
    return buildNotFoundMetadata({
      title: "Year Not Found",
      description: "The requested activity year could not be found.",
    });
  }

  if (rawPageNumber === undefined) {
    const years = await getActivityYearCounts();
    const match = years.find((entry) => entry.year === year);
    if (!match) {
      return buildNotFoundMetadata({
        title: "Year Not Found",
        description: "No activities were logged in the requested year.",
      });
    }
    return buildSeoMetadata({
      title: `${year} in Review — Activities`,
      description: `Every book, film, show, game, and match logged by the Lyóvson family in ${year}.`,
      canonicalPath: activitiesYearRoute(year),
      image: {
        url: buildDynamicOgImageUrl({
          eyebrow: "Annual Ledger",
          title: `${year} in Review`,
          meta: `${match.count} logged ${match.count === 1 ? "entry" : "entries"}`,
        }),
        width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
        height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
        alt: `${year} in Review`,
      },
    });
  }

  const pageNumber = parsePageNumber(rawPageNumber);
  if (!(pageNumber !== null && pageNumber > 1)) {
    return buildNotFoundMetadata({
      title: "Page Not Found",
      description: "The requested activity page could not be found.",
    });
  }

  const response = await getActivitiesByYear(
    year,
    pageNumber,
    ACTIVITIES_PER_PAGE
  );
  if (response.docs.length === 0 || pageNumber > response.totalPages) {
    return buildNotFoundMetadata({
      title: "Page Not Found",
      description: "The requested activity page could not be found.",
    });
  }

  return buildPaginatedArchiveMetadata({
    title: `${year} Activities — Page ${pageNumber}`,
    description: `Activities logged in ${year} — Page ${pageNumber}.`,
    canonicalPath: activitiesYearPageRoute(year, pageNumber),
    pageNumber,
  });
}

export async function getActivityYearStaticParams() {
  "use cache";
  cacheTag("activities");
  cacheLife("static");

  const years = await getActivityYearCounts();
  return ensureStaticParams(
    years.map(({ year }) => ({ year: String(year) })),
    { year: String(new Date().getUTCFullYear()) }
  );
}

export async function getActivityYearPaginatedStaticParams() {
  "use cache";
  cacheTag("activities");
  cacheLife("static");

  const years = await getActivityYearCounts();
  const params = years.flatMap(({ count, year }) =>
    getPaginatedStaticParams(count, ACTIVITIES_PER_PAGE).map((pageNumber) => ({
      pageNumber,
      year: String(year),
    }))
  );

  return ensureStaticParams(params, {
    pageNumber: "__placeholder__",
    year: String(new Date().getUTCFullYear()),
  });
}
