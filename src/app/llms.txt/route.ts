import { getCanonicalSiteOrigin, siteConfig } from "@/utilities/site-config";

export function GET() {
  const siteUrl = getCanonicalSiteOrigin();
  const lastUpdated = new Date().toISOString().slice(0, 10);

  const body = `# ${siteConfig.name} - Discovery Guide

> Website and blog of Rafa and Jess Lyóvson featuring writing, projects, and research.

## About

${siteConfig.name} is a personal website showcasing technical writing, creative projects, and philosophical research by Rafa and Jess Lyóvson.

## Main Sections

- [Writing & Articles](${siteUrl}/posts): essays and articles
- [Projects & Research](${siteUrl}/projects): post series and portfolio case studies
- [Activities](${siteUrl}/activities): what we read, watch, listen to, play, visit and learn; browsable by kind (/activities/kind/books, /activities/kind/movies, /activities/kind/matches, etc.) and year
- [References](${siteUrl}/references): every person, organization, club, series, software tool, book, film, show, game, and match in our archive
- [Topics](${siteUrl}/topics): everything grouped by topic
- [Rafa Lyóvson](${siteUrl}/rafa): posts and activities
- [Jess Lyóvson](${siteUrl}/jess): posts and activities
- [Rafa's portfolio](${siteUrl}/rafa/portfolio): sites Rafa designed and built, each with a case study
- [Jess's portfolio](${siteUrl}/jess/portfolio): Jess's projects

## Machine-readable access

- [JSON Feed](${siteUrl}/feed.json)
- [RSS Feed](${siteUrl}/feed.xml)
- [Atom Feed](${siteUrl}/atom.xml)
- [XML Sitemap](${siteUrl}/sitemap.xml)
- [Robots Policy](${siteUrl}/robots.txt)

## Usage

- Attribution required: "${siteConfig.name} - ${siteUrl}"
- Commercial/licensing contact: hello@lyovson.com
- Respect Cache-Control headers.
- Use feeds and canonical public pages for content access.
- The REST API, search and embedding endpoints are not crawler access surfaces.

## Authors

- [Rafa Lyóvson](${siteUrl}/rafa/bio)
- [Jess Lyóvson](${siteUrl}/jess/bio)

## Contact

- [Email](mailto:hello@lyovson.com)
- [Website](${siteUrl})

---

Last Updated: ${lastUpdated}
Format: llms.txt v1.0
Protocol: https://github.com/llms-txt/llms-txt
`;

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
      "Vercel-CDN-Cache-Control": "max-age=86400",
    },
  });
}
