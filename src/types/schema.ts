// Schema.org TypeScript types for SEO-optimized structured data

type SchemaContext = "https://schema.org";

interface BaseSchema {
  "@context": SchemaContext;
  "@id"?: string;
  "@type": string;
}

interface ImageObjectNested {
  "@type": "ImageObject";
  caption?: string;
  height?: number;
  url: string;
  width?: number;
}

export interface NestedPersonSchema {
  "@id"?: string;
  "@type": "Person";
  description?: string;
  email?: string;
  image?: string | ImageObjectNested;
  jobTitle?: string;
  knowsAbout?: string[];
  name: string;
  sameAs?: string[];
  url?: string;
}

export type PersonSchema = BaseSchema & NestedPersonSchema;

export interface NestedOrganizationSchema {
  "@id"?: string;
  "@type": "Organization";
  description?: string;
  email?: string;
  logo?: ImageObjectNested;
  member?: NestedPersonSchema[];
  name: string;
  sameAs?: string[];
  url: string;
}

export type OrganizationSchema = BaseSchema & NestedOrganizationSchema;

interface AboutWebSite {
  "@type": "WebSite";
  creator?: NestedPersonSchema[];
  dateCreated?: string;
  keywords?: string;
  name: string;
  url: string;
}

interface AboutSeries {
  "@type": "CreativeWorkSeries";
  author?: NestedPersonSchema[];
  endDate?: string;
  name: string;
  startDate?: string;
  url: string;
}

export interface ReviewSchemaNested {
  "@type": "Review";
  author: NestedPersonSchema;
  datePublished?: string;
  reviewBody?: string;
  reviewRating?: {
    "@type": "Rating";
    bestRating: number;
    ratingValue: number;
    worstRating: number;
  };
}

export interface ReferenceEntitySchema {
  "@type":
    | "Article"
    | "Book"
    | "CreativeWorkSeries"
    | "Event"
    | "Movie"
    | "MusicAlbum"
    | "Organization"
    | "Person"
    | "Place"
    | "PodcastSeries"
    | "SoftwareApplication"
    | "SportsEvent"
    | "TVSeries"
    | "Thing"
    | "VideoGame"
    | "VideoObject";
  author?: { "@type": "Person" | "Organization"; name: string };
  awayTeam?: { "@type": "SportsTeam"; name: string };
  datePublished?: string;
  description?: string;
  endDate?: string;
  eventAttendanceMode?: "https://schema.org/OfflineEventAttendanceMode";
  eventStatus?: "https://schema.org/EventScheduled";
  homeTeam?: { "@type": "SportsTeam"; name: string };
  image?: string;
  location?: {
    "@type": "Place";
    name: string;
    address?: { "@type": "PostalAddress"; addressLocality: string };
  };
  name: string;
  organizer?: { "@type": "Organization"; name: string; url?: string };
  performer?: Array<{ "@type": "SportsTeam"; name: string }>;
  review?: ReviewSchemaNested[];
  sameAs?: string | string[];
  startDate?: string;
  url?: string;
}

export type ArticleSchema = BaseSchema & {
  "@type": "Article" | "BlogPosting" | "TechArticle";
  headline: string;
  description?: string;
  image?: string | ImageObjectNested | Array<string | ImageObjectNested>;
  datePublished: string;
  dateModified?: string;
  author: NestedPersonSchema | NestedPersonSchema[];
  publisher: NestedOrganizationSchema;
  mainEntityOfPage: {
    "@type": "WebPage";
    "@id": string;
  };
  keywords?: string;
  articleSection?: string;
  about?: AboutWebSite;
  wordCount?: number;
  inLanguage?: string;
};

interface BreadcrumbListItem {
  "@type": "ListItem";
  item?: string;
  name: string;
  position: number;
}

export type BreadcrumbListSchema = BaseSchema & {
  "@type": "BreadcrumbList";
  itemListElement: BreadcrumbListItem[];
};

export type CollectionPageSchema = BaseSchema & {
  "@type": "CollectionPage";
  name: string;
  description?: string;
  url: string;
  about?: AboutSeries | ReferenceEntitySchema;
  mainEntity?: {
    "@type": "ItemList";
    numberOfItems: number;
    itemListElement?: Array<{
      "@type": "ListItem";
      position: number;
      url: string;
    }>;
  };
  inLanguage?: string;
};

export type ProfilePageSchema = BaseSchema & {
  "@type": "ProfilePage";
  name: string;
  description?: string;
  url: string;
  mainEntity: NestedPersonSchema;
  inLanguage?: string;
};

export type WebSiteSchema = BaseSchema & {
  "@type": "WebSite";
  name: string;
  alternateName?: string[];
  url: string;
  description?: string;
  inLanguage?: string;
  potentialAction?: {
    "@type": "SearchAction";
    target: string;
    "query-input": string;
  };
  publisher?: NestedOrganizationSchema;
  author?: NestedPersonSchema | NestedPersonSchema[];
};

type Schema =
  | ArticleSchema
  | PersonSchema
  | OrganizationSchema
  | BreadcrumbListSchema
  | CollectionPageSchema
  | ProfilePageSchema
  | WebSiteSchema;

export interface JsonLdProps {
  data: Schema | Schema[];
}
