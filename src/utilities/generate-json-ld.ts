/**
 * JSON-LD Schema generation utilities for SEO.
 *
 * Uses top-level `@context` only (never repeated on nested nodes) and stable
 * `@id` identifiers so Organization, WebSite, and Person graphs link cleanly.
 *
 * @module generate-json-ld
 * @see https://schema.org
 * @see https://developers.google.com/search/docs/appearance/structured-data
 */

import type { Reference } from "@/payload-types";
import type {
  ArticleSchema,
  BreadcrumbListSchema,
  CollectionPageSchema,
  NestedOrganizationSchema,
  NestedPersonSchema,
  OrganizationSchema,
  PersonSchema,
  ProfilePageSchema,
  ReferenceEntitySchema,
  ReviewSchemaNested,
  WebSiteSchema,
} from "@/types/schema";

import { absoluteUrl, lyovsonRoute } from "./routes";
import {
  getCanonicalSiteOrigin,
  getKnownLyovsonContactEmail,
  getSiteEntityAuthorData,
  PUBLIC_CONTACT_EMAIL,
  siteConfig,
} from "./site-config";

const DEFAULT_IMAGE_HEIGHT = 630;
const DEFAULT_IMAGE_WIDTH = 1200;

const SITE_ORIGIN = getCanonicalSiteOrigin();
const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
const WEBSITE_ID = `${SITE_ORIGIN}/#website`;

interface PersonDataParams {
  avatarUrl?: string;
  bio?: string;
  email?: string;
  expertise?: string[];
  jobTitle?: string;
  name: string;
  sameAs?: string[];
  username: string;
}

function buildNestedPerson(data: PersonDataParams): NestedPersonSchema {
  const personUrl = absoluteUrl(lyovsonRoute(data.username));
  return {
    "@type": "Person",
    "@id": `${personUrl}#person`,
    name: data.name,
    url: personUrl,
    email: data.email ?? getKnownLyovsonContactEmail(data.username),
    image: data.avatarUrl,
    jobTitle: data.jobTitle,
    description: data.bio,
    sameAs: data.sameAs?.length ? data.sameAs : undefined,
    knowsAbout: data.expertise,
  };
}

const siteMemberSchemas: NestedPersonSchema[] = getSiteEntityAuthorData().map(
  (author) =>
    buildNestedPerson({
      name: author.name,
      username: author.username,
      email: author.email,
      sameAs: author.sameAs,
    })
);

const nestedOrganizationData: NestedOrganizationSchema = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: siteConfig.name,
  url: SITE_ORIGIN,
  email: PUBLIC_CONTACT_EMAIL,
  logo: {
    "@type": "ImageObject",
    url: absoluteUrl(siteConfig.logoPath),
    width: 512,
    height: 512,
  },
  sameAs: getSiteEntityAuthorData().flatMap((author) => author.sameAs),
  member: siteMemberSchemas,
  description:
    "Website and blog of Rafa and Jess Lyóvson featuring writing, projects, and research.",
};

const organizationData: OrganizationSchema = {
  "@context": "https://schema.org",
  ...nestedOrganizationData,
};

const websiteData: WebSiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  name: siteConfig.name,
  alternateName: [...siteConfig.alternateNames],
  url: SITE_ORIGIN,
  description: organizationData.description,
  inLanguage: "en-US",
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_ORIGIN}/search?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
  publisher: nestedOrganizationData,
  author: siteMemberSchemas,
};

interface ArticleDataParams {
  /** For case studies: the site the article describes. */
  about?: {
    creators?: PersonDataParams[];
    dateCreated?: string;
    keywords?: string[];
    name: string;
    url: string;
  };
  articleSection?: string;
  authors?: PersonDataParams[];
  description?: string;
  imageHeight?: number;
  imageUrl?: string;
  imageWidth?: number;
  keywords?: string[];
  pathPrefix?: string;
  publishedAt?: string;
  slug: string;
  title: string;
  updatedAt?: string;
  url?: string;
  wordCount?: number;
}

export function generateArticleSchema(data: ArticleDataParams): ArticleSchema {
  const pathPrefix = data.pathPrefix || "/posts";
  const articleUrl = data.url || absoluteUrl(`${pathPrefix}/${data.slug}`);

  const imageObject = data.imageUrl
    ? {
        "@type": "ImageObject" as const,
        url: data.imageUrl,
        width: data.imageWidth || DEFAULT_IMAGE_WIDTH,
        height: data.imageHeight || DEFAULT_IMAGE_HEIGHT,
      }
    : undefined;

  const authorSchemas: NestedPersonSchema[] =
    data.authors && data.authors.length > 0
      ? data.authors.map((author) => buildNestedPerson(author))
      : [
          {
            "@type": "Person",
            name: "Lyóvson Team",
            url: SITE_ORIGIN,
          },
        ];

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: data.title,
    description: data.description,
    image: imageObject,
    datePublished:
      data.publishedAt || data.updatedAt || new Date().toISOString(),
    dateModified: data.updatedAt || new Date().toISOString(),
    author: authorSchemas,
    publisher: nestedOrganizationData,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    keywords: data.keywords?.join(", "),
    articleSection: data.articleSection,
    about: data.about
      ? {
          "@type": "WebSite",
          name: data.about.name,
          url: data.about.url,
          creator: data.about.creators?.length
            ? data.about.creators.map((creator) => buildNestedPerson(creator))
            : undefined,
          dateCreated: data.about.dateCreated,
          keywords: data.about.keywords?.join(", "),
        }
      : undefined,
    wordCount: data.wordCount,
    inLanguage: "en-US",
  };
}

export function generatePersonSchema(data: PersonDataParams): PersonSchema {
  return {
    "@context": "https://schema.org",
    ...buildNestedPerson(data),
  };
}

export function generateProfilePageSchema({
  description,
  person,
  url,
}: {
  description?: string;
  person: PersonSchema | NestedPersonSchema;
  url: string;
}): ProfilePageSchema {
  const { "@context": _context, ...nestedPerson } = person as PersonSchema;
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: nestedPerson.name,
    description,
    url,
    mainEntity: nestedPerson,
    inLanguage: "en-US",
  };
}

interface BreadcrumbItem {
  name: string;
  url?: string;
}

export function generateBreadcrumbSchema(
  items: BreadcrumbItem[]
): BreadcrumbListSchema {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

const REFERENCE_SCHEMA_TYPES: Record<
  Reference["type"],
  ReferenceEntitySchema["@type"]
> = {
  article: "Article",
  book: "Book",
  course: "Thing",
  event: "Event",
  match: "SportsEvent",
  movie: "Movie",
  music: "MusicAlbum",
  organization: "Organization",
  other: "Thing",
  person: "Person",
  place: "Place",
  podcast: "PodcastSeries",
  series: "CreativeWorkSeries",
  software: "SoftwareApplication",
  tvShow: "TVSeries",
  video: "VideoObject",
  videoGame: "VideoGame",
};

interface ReferenceReviewInput {
  author: PersonDataParams;
  datePublished?: string;
  note?: string | null;
  rating?: number | null;
}

const NON_CREATIVE_AUTHOR_TYPES = new Set<Reference["type"]>([
  "match",
  "person",
  "organization",
]);

function getMatchTeam(
  party: Reference["home"] | Reference["away"]
): { "@type": "SportsTeam"; name: string } | undefined {
  if (typeof party === "object" && party?.title) {
    return { "@type": "SportsTeam", name: party.title };
  }
  return undefined;
}

/** Assumed match length (90 min + half-time + stoppage) when no end time is stored. */
const MATCH_DURATION_MS = 2 * 60 * 60 * 1000;

function getEventEndDate(reference: Reference): string | undefined {
  if (reference.type !== "match" || !reference.kickoff) {
    return undefined;
  }
  const start = new Date(reference.kickoff).getTime();
  if (Number.isNaN(start)) {
    return undefined;
  }
  return new Date(start + MATCH_DURATION_MS).toISOString();
}

function getEventOrganizer(
  reference: Reference
): { "@type": "Organization"; name: string; url?: string } | undefined {
  const competition = reference.competition;
  if (typeof competition === "object" && competition?.title) {
    return {
      "@type": "Organization",
      name: competition.title,
      url: competition.url || undefined,
    };
  }
  return undefined;
}

function getEventLocation(
  reference: Reference
): ReferenceEntitySchema["location"] {
  const venue = reference.venue?.trim();
  const locality = reference.location?.trim();
  if (!(venue || locality)) {
    return undefined;
  }
  return {
    "@type": "Place",
    name: venue || locality || "",
    address: locality
      ? { "@type": "PostalAddress", addressLocality: locality }
      : undefined,
  };
}

function getReferenceLocation(
  reference: Reference,
  isEventLike: boolean
): ReferenceEntitySchema["location"] {
  if (isEventLike) {
    return getEventLocation(reference);
  }
  const locationName = [reference.venue, reference.location]
    .filter(Boolean)
    .join(", ");
  return locationName ? { "@type": "Place", name: locationName } : undefined;
}

function buildReferenceReviews(
  reviews: ReferenceReviewInput[]
): ReviewSchemaNested[] | undefined {
  const mapped: ReviewSchemaNested[] = reviews
    .filter(
      (review) =>
        Boolean(review.note?.trim()) ||
        (review.rating !== null && review.rating !== undefined)
    )
    .map((review) => ({
      "@type": "Review",
      author: buildNestedPerson(review.author),
      datePublished: review.datePublished,
      reviewBody: review.note?.trim() || undefined,
      reviewRating:
        review.rating !== null && review.rating !== undefined
          ? {
              "@type": "Rating",
              ratingValue: review.rating,
              bestRating: 10,
              worstRating: 1,
            }
          : undefined,
    }));
  return mapped.length > 0 ? mapped : undefined;
}

function buildReferenceSameAs(
  reference: Reference
): string | string[] | undefined {
  const wikidataUrl = reference.wikidataId
    ? `https://www.wikidata.org/wiki/${reference.wikidataId}`
    : null;
  const urls = [
    ...new Set(
      [reference.url, wikidataUrl, reference.grokipediaUrl]
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value))
    ),
  ];
  if (urls.length === 0) {
    return undefined;
  }
  return urls.length === 1 ? urls[0] : urls;
}

export function generateReferenceAboutSchema({
  description,
  imageUrl,
  makers,
  reference,
  reviews = [],
  url,
}: {
  description?: string;
  imageUrl?: string;
  makers?: string | null;
  reference: Reference;
  reviews?: ReferenceReviewInput[];
  url: string;
}): ReferenceEntitySchema {
  const entityType = REFERENCE_SCHEMA_TYPES[reference.type] ?? "Thing";
  const isMatch = reference.type === "match";
  const isEventLike = isMatch || reference.type === "event";
  const homeTeam = isMatch ? getMatchTeam(reference.home) : undefined;
  const awayTeam = isMatch ? getMatchTeam(reference.away) : undefined;

  return {
    "@type": entityType,
    name: reference.title,
    url,
    description,
    image: imageUrl,
    sameAs: buildReferenceSameAs(reference),
    datePublished: reference.year ? String(reference.year) : undefined,
    author:
      makers && !NON_CREATIVE_AUTHOR_TYPES.has(reference.type)
        ? { "@type": "Person", name: makers }
        : undefined,
    startDate: isEventLike ? reference.kickoff || undefined : undefined,
    endDate: isEventLike ? getEventEndDate(reference) : undefined,
    eventStatus: isEventLike ? "https://schema.org/EventScheduled" : undefined,
    eventAttendanceMode: isEventLike
      ? "https://schema.org/OfflineEventAttendanceMode"
      : undefined,
    organizer: isEventLike ? getEventOrganizer(reference) : undefined,
    performer:
      homeTeam || awayTeam
        ? [homeTeam, awayTeam].filter((team) => team !== undefined)
        : undefined,
    location: getReferenceLocation(reference, isEventLike),
    homeTeam,
    awayTeam,
    review: buildReferenceReviews(reviews),
  };
}

interface CollectionPageDataParams {
  about?:
    | {
        creators?: PersonDataParams[];
        endDate?: string;
        name: string;
        startDate?: string;
      }
    | ReferenceEntitySchema;
  description?: string;
  itemCount?: number;
  items?: Array<{ url: string }>;
  name: string;
  url: string;
}

function normalizeCollectionAbout(
  about: CollectionPageDataParams["about"],
  url: string
): CollectionPageSchema["about"] {
  if (!about) {
    return undefined;
  }
  if ("@type" in about) {
    return about;
  }
  return {
    "@type": "CreativeWorkSeries",
    name: about.name,
    url,
    author: about.creators?.length
      ? about.creators.map((creator) => buildNestedPerson(creator))
      : undefined,
    startDate: about.startDate,
    endDate: about.endDate,
  };
}

export function generateCollectionPageSchema(
  data: CollectionPageDataParams
): CollectionPageSchema {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: data.name,
    description: data.description,
    url: data.url,
    about: normalizeCollectionAbout(data.about, data.url),
    mainEntity:
      data.itemCount === undefined
        ? undefined
        : {
            "@type": "ItemList",
            numberOfItems: data.itemCount,
            itemListElement: data.items?.map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              url: item.url,
            })),
          },
    inLanguage: "en-US",
  };
}

export function getSiteEntitySchemas(): [WebSiteSchema, OrganizationSchema] {
  return [websiteData, organizationData];
}
