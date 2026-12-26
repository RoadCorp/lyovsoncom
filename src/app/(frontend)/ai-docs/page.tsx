import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import type { ReactNode } from "react";
import {
  GRID_SLOTS,
  GridCard,
  GridCardArchiveTitle,
  GridCardSection,
  GridCardTableOfContents,
} from "@/components/grid";
import { Finis } from "@/components/ornaments";
import { PublicPageBoundary } from "@/components/public-page-boundary";
import { formatShortDate } from "@/utilities/date";
import type { LexicalHeading } from "@/utilities/extract-lexical-headings";
import { buildDynamicOgImageUrl } from "@/utilities/og-image";
import {
  buildSeoMetadata,
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";
import {
  getCanonicalSiteOrigin,
  PUBLIC_CONTACT_EMAIL,
} from "@/utilities/site-config";

export const prefetch = "partial";

const DOCS_SECTION_CLASS_NAME = "docs-shell p-6 md:p-8";
const PANEL_CLASS_NAME = "surface-panel surface-docs-panel min-w-0";

async function getLastUpdatedLabel() {
  "use cache";
  cacheLife("static");

  return formatShortDate("2026-06-04T00:00:00Z");
}

export const metadata: Metadata = {
  ...buildSeoMetadata({
    title: "Crawler Access Policy",
    description:
      "Crawler access policy for Lyóvson.com, including feeds, sitemap, robots policy, attribution, and contact information.",
    canonicalPath: "/ai-docs",
    keywords: ["crawler policy", "feeds", "sitemap", "robots.txt"],
    image: {
      url: buildDynamicOgImageUrl({
        eyebrow: "Documentation",
        title: "Crawler Access Policy",
        meta: "Feeds, sitemap & robots policy",
      }),
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      alt: "Crawler Access Policy",
    },
    robots: {
      index: false,
      follow: false,
    },
  }),
};

function ExternalLink({
  children,
  href,
}: {
  children: ReactNode;
  href: string;
}) {
  return (
    <a
      className="content-link"
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      {children}
    </a>
  );
}

const SECTIONS = [
  { id: "recommended-access", level: 2, text: "Recommended Access" },
  { id: "usage-policy", level: 2, text: "Usage Policy" },
  { id: "contact", level: 2, text: "Contact" },
] as const satisfies LexicalHeading[];

function DocSection({
  children,
  index,
}: {
  children: ReactNode;
  index: number;
}) {
  const { id, text } = SECTIONS[index];
  return (
    <GridCard
      aria-labelledby={id}
      as="section"
      interactive={false}
      variant="content"
    >
      <GridCardSection className={DOCS_SECTION_CLASS_NAME}>
        <h2 className="scroll-mt-24 text-xl" id={id}>
          {text}
        </h2>
        {children}
      </GridCardSection>
    </GridCard>
  );
}

async function AIDocsContent() {
  const siteUrl = getCanonicalSiteOrigin();
  const lastUpdated = await getLastUpdatedLabel();

  return (
    <>
      <GridCardArchiveTitle
        crest={true}
        description="Automated clients should use cached public pages, feeds, sitemap, and robots policy. REST, GraphQL, media proxy, search, and vector embedding endpoints are not crawler access surfaces."
        eyebrow="For automated clients"
        slot="docTitle"
        status={`Updated ${lastUpdated}`}
        title="Crawler Access Policy"
      />

      <GridCardTableOfContents
        className={GRID_SLOTS.docRail}
        headings={[...SECTIONS]}
      />

      <div className={GRID_SLOTS.docBody}>
        <DocSection index={0}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className={PANEL_CLASS_NAME}>
              <h3 className="mb-2 font-medium">Feeds</h3>
              <ul className="space-y-1 text-sm">
                <li>
                  <ExternalLink href={`${siteUrl}/feed.xml`}>
                    RSS feed
                  </ExternalLink>
                </li>
                <li>
                  <ExternalLink href={`${siteUrl}/feed.json`}>
                    JSON feed
                  </ExternalLink>
                </li>
                <li>
                  <ExternalLink href={`${siteUrl}/atom.xml`}>
                    Atom feed
                  </ExternalLink>
                </li>
              </ul>
            </div>
            <div className={PANEL_CLASS_NAME}>
              <h3 className="mb-2 font-medium">Discovery</h3>
              <ul className="space-y-1 text-sm">
                <li>
                  <ExternalLink href={`${siteUrl}/sitemap.xml`}>
                    XML sitemap
                  </ExternalLink>
                </li>
                <li>
                  <ExternalLink href={`${siteUrl}/robots.txt`}>
                    Robots policy
                  </ExternalLink>
                </li>
                <li>
                  <ExternalLink href={`${siteUrl}/llms.txt`}>
                    Discovery guide
                  </ExternalLink>
                </li>
              </ul>
            </div>
          </div>
        </DocSection>

        <DocSection index={1}>
          <div className="space-y-4">
            <div className={`${PANEL_CLASS_NAME} px-5 py-4`}>
              <h3 className="mb-2 font-medium">Do</h3>
              <ul className="space-y-1 text-sm">
                <li>Respect Cache-Control and robots.txt directives.</li>
                <li>Use canonical page URLs and feeds for content access.</li>
                <li>Include a descriptive User-Agent for automated access.</li>
              </ul>
            </div>
            <div className={`${PANEL_CLASS_NAME} px-5 py-4`}>
              <h3 className="mb-2 font-medium">Do Not</h3>
              <ul className="space-y-1 text-sm">
                <li>Probe private, admin, or environment-file paths.</li>
                <li>
                  Use Payload REST, GraphQL, media proxy, or search routes.
                </li>
                <li>Fetch vector embeddings or trigger on-demand AI work.</li>
              </ul>
            </div>
          </div>
        </DocSection>

        <DocSection index={2}>
          <p>
            Contact {PUBLIC_CONTACT_EMAIL} before high-volume access, licensing
            requests, or custom data access.
          </p>
          <p>
            <ExternalLink href={`mailto:${PUBLIC_CONTACT_EMAIL}`}>
              {PUBLIC_CONTACT_EMAIL}
            </ExternalLink>
          </p>
          <Finis />
        </DocSection>
      </div>
    </>
  );
}

export default function AIDocsPage() {
  return (
    <PublicPageBoundary skeleton="document">
      <AIDocsContent />
    </PublicPageBoundary>
  );
}
