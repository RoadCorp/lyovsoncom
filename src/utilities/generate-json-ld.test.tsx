import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { JsonLd } from "@/components/json-ld";
import type { Reference } from "@/payload-types";
import {
  generateArticleSchema,
  generatePersonSchema,
  generateProfilePageSchema,
  generateReferenceAboutSchema,
  getSiteEntitySchemas,
} from "./generate-json-ld";
import {
  getKnownLyovsonContactEmail,
  getLyovsonContactEmail,
  PUBLIC_CONTACT_EMAIL,
} from "./site-config";

function findNestedContextKeys(value: unknown, depth = 0): string[] {
  if (!value || typeof value !== "object") {
    return [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => findNestedContextKeys(item, depth + 1));
  }
  const hits: string[] = [];
  for (const [key, nested] of Object.entries(value)) {
    if (key === "@context" && depth > 0) {
      hits.push(`depth-${depth}`);
    }
    hits.push(...findNestedContextKeys(nested, depth + 1));
  }
  return hits;
}

describe("contact email configuration", () => {
  it("resolves per-person public emails and falls back to hello@", () => {
    expect(getLyovsonContactEmail("rafa")).toBe("rafa@lyovson.com");
    expect(getLyovsonContactEmail("jess")).toBe("jess@lyovson.com");
    expect(getLyovsonContactEmail("RAFA")).toBe("rafa@lyovson.com");
    expect(getLyovsonContactEmail("guest")).toBe(PUBLIC_CONTACT_EMAIL);
    expect(getLyovsonContactEmail(undefined)).toBe(PUBLIC_CONTACT_EMAIL);
    expect(getKnownLyovsonContactEmail("guest")).toBeUndefined();
  });
});

describe("structured data graphs", () => {
  it("includes hello@ on Organization, opaque 512px logo, per-person emails, and zero nested @context", () => {
    const [website, organization] = getSiteEntitySchemas();

    expect(organization["@id"]).toBe("https://www.lyovson.com/#organization");
    expect(website["@id"]).toBe("https://www.lyovson.com/#website");
    expect(organization.logo?.url).toBe(
      "https://www.lyovson.com/android-chrome-maskable-512x512.png"
    );
    expect(organization.email).toBe("hello@lyovson.com");
    expect(organization.member?.map((member) => member.email)).toEqual([
      "rafa@lyovson.com",
      "jess@lyovson.com",
    ]);
    expect(
      Array.isArray(website.author)
        ? website.author.map((author) => author.email)
        : []
    ).toEqual(["rafa@lyovson.com", "jess@lyovson.com"]);
    expect(findNestedContextKeys(website)).toEqual([]);
    expect(findNestedContextKeys(organization)).toEqual([]);
  });

  it("sets per-person email and omits nested @context on ProfilePage and Article schemas", () => {
    const rafa = generatePersonSchema({
      name: "Rafa Lyóvson",
      username: "rafa",
    });
    const jess = generatePersonSchema({
      name: "Jess Lyóvson",
      username: "jess",
    });
    const guest = generatePersonSchema({
      name: "Guest Author",
      username: "guest",
    });

    expect(rafa.email).toBe("rafa@lyovson.com");
    expect(jess.email).toBe("jess@lyovson.com");
    expect(guest.email).toBeUndefined();

    const profilePage = generateProfilePageSchema({
      person: rafa,
      url: "https://www.lyovson.com/rafa/bio",
    });
    expect(profilePage.mainEntity.email).toBe("rafa@lyovson.com");
    expect(findNestedContextKeys(profilePage)).toEqual([]);

    const article = generateArticleSchema({
      title: "Testing Structured Data",
      slug: "testing-structured-data",
      authors: [{ name: "Rafa Lyóvson", username: "rafa" }],
      articleSection: "Tech",
      wordCount: 1250,
    });
    expect(article.articleSection).toBe("Tech");
    expect(article.wordCount).toBe(1250);
    expect(findNestedContextKeys(article)).toEqual([]);
  });

  it("emits typed Reference entity schemas with Review + Rating and SportsEvent match fields", () => {
    const bookAbout = generateReferenceAboutSchema({
      reference: {
        id: 10,
        slug: "leviathan-wakes",
        title: "Leviathan Wakes",
        type: "book",
        year: 2011,
        url: "https://openlibrary.org/works/OL16060248W",
      } as unknown as Reference,
      makers: "James S. A. Corey",
      url: "https://www.lyovson.com/references/leviathan-wakes",
      reviews: [
        {
          author: { name: "Rafa Lyóvson", username: "rafa" },
          datePublished: "2026-10-01T00:00:00.000Z",
          note: "Propulsive sci-fi noir.",
          rating: 9,
        },
      ],
    });
    expect(bookAbout["@type"]).toBe("Book");
    expect(bookAbout.sameAs).toBe("https://openlibrary.org/works/OL16060248W");

    const linkedBookAbout = generateReferenceAboutSchema({
      reference: {
        id: 11,
        slug: "dune",
        title: "Dune",
        type: "book",
        year: 1965,
        url: "https://openlibrary.org/works/OL893415W",
        wikidataId: "Q188695",
        grokipediaUrl: "https://grokipedia.com/page/Dune_(novel)",
      } as unknown as Reference,
      makers: "Frank Herbert",
      url: "https://www.lyovson.com/references/dune",
    });
    expect(linkedBookAbout.sameAs).toEqual([
      "https://openlibrary.org/works/OL893415W",
      "https://www.wikidata.org/wiki/Q188695",
      "https://grokipedia.com/page/Dune_(novel)",
    ]);
    expect(bookAbout.author).toEqual({
      "@type": "Person",
      name: "James S. A. Corey",
    });
    expect(bookAbout.review?.[0]?.reviewRating).toEqual({
      "@type": "Rating",
      ratingValue: 9,
      bestRating: 10,
      worstRating: 1,
    });
    expect(findNestedContextKeys(bookAbout, 1)).toEqual([]);

    const matchAbout = generateReferenceAboutSchema({
      reference: {
        id: 138,
        slug: "newcastle-united-vs-manchester-united-2026-12-02",
        title: "Newcastle United vs Manchester United",
        type: "match",
        kickoff: "2026-12-02T20:15:00.000Z",
        venue: "St. James' Park",
        home: { title: "Newcastle United" },
        away: { title: "Manchester United" },
      } as unknown as Reference,
      makers: "Premier League",
      url: "https://www.lyovson.com/references/newcastle-united-vs-manchester-united-2026-12-02",
    });
    expect(matchAbout["@type"]).toBe("SportsEvent");
    expect(matchAbout.author).toBeUndefined();
    expect(matchAbout.homeTeam).toEqual({
      "@type": "SportsTeam",
      name: "Newcastle United",
    });
    expect(matchAbout.awayTeam).toEqual({
      "@type": "SportsTeam",
      name: "Manchester United",
    });
    expect(matchAbout.endDate).toBe("2026-12-02T22:15:00.000Z");
    expect(matchAbout.eventStatus).toBe("https://schema.org/EventScheduled");
    expect(matchAbout.performer).toHaveLength(2);
    expect(matchAbout.location).toEqual({
      "@type": "Place",
      name: "St. James' Park",
      address: undefined,
    });
  });

  it("escapes < characters in JsonLd output to prevent script breakout", () => {
    const markup = renderToStaticMarkup(
      <JsonLd
        data={generateArticleSchema({
          title: "</script><script>alert(1)</script>",
          slug: "xss-test",
        })}
      />
    );
    expect(markup).not.toContain("</script><script>");
    expect(markup).toContain("\\u003c/script>");
  });
});
