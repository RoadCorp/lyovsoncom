import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { metadata as globalNotFoundMetadata } from "@/app/global-not-found";
import { YouTubeBlock } from "@/blocks/YouTube/component";
import { YouTubePlayer } from "@/blocks/YouTube/you-tube-player";
import { GridCardCaptioned } from "@/components/grid/card/caption";
import { GridCardNotFound } from "@/components/grid/card/empty-state";
import { GridCardHero } from "@/components/grid/card/hero/post-hero";
import { GridCardRelatedPosts } from "@/components/grid/card/related";
import type { Post } from "@/payload-types";
import type { PostSummary } from "@/utilities/post-summary";

vi.mock("./fonts", () => ({ fontVariables: "mock-fonts" }));
vi.mock("./globals.css", () => ({}));
vi.mock("@/components/RichText", () => ({ default: () => null }));

const FRONTEND = import.meta.dirname;
const ROOT = path.resolve(FRONTEND, "../../..");
const read = (file: string) => readFileSync(file, "utf8");

const globalsCss = read(path.join(FRONTEND, "globals.css"));
const proseCss = read(path.join(FRONTEND, "_styles/prose.css"));
const gridCss = read(path.join(FRONTEND, "_styles/grid.css"));
const cardsCss = read(path.join(FRONTEND, "_styles/cards.css"));
const nextConfig = read(path.join(ROOT, "next.config.ts"));

const CASE_STUDY_STICKY_RE =
  /\.grid-slot-case-study-rail[\s\S]*?position:\s*sticky;/u;
const POST_RAIL_STICKY_RE =
  /\.grid-slot-post-rail:not\(\[data-has-contents\],\s*:has\(> \.post-rail-contents\)\)[\s\S]*?position:\s*sticky;/u;
const DOC_RAIL_STICKY_RE = /\.grid-slot-doc-rail[\s\S]*?position:\s*sticky;/u;
const HERO_ROW_BETWEEN_RE =
  /justify-between[^>]*>[\s\S]*?eyebrow-list[\s\S]*?hero-back-link/u;
const IMG_SRC_YTIMG_RE = /img-src[^;]*i\.ytimg\.com/u;
const CARD_DEK_MARKUP_RE = /class="card-dek"[^>]*>(?<markup>.*?)<\/p>/u;
const CARD_DEK_CLAMP_TWO_RE = /\.card-dek\s*\{[^}]*-webkit-line-clamp:\s*2;/u;
const MONUMENT_TOKEN_RE = /^\s*--text-monument:/mu;

function extractAtRule(css: string, header: string): string {
  const index = css.indexOf(header);
  if (index === -1) {
    return "";
  }
  const open = css.indexOf("{", index);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") {
      depth++;
    } else if (css[i] === "}") {
      depth--;
      if (depth === 0) {
        return css.slice(open + 1, i);
      }
    }
  }
  return "";
}

const samplePost = {
  id: 1,
  slug: "the-vercel-stack",
  title: "The Vercel Stack",
  description:
    "The ungodly amount of time spent to create a perfect X bio is more than compensated by the time saved every day.",
  type: "article",
  publishedAt: "2025-10-13T00:00:00.000Z",
  featuredImage: null,
  populatedAuthors: [{ id: 1, name: "Rafa Lyóvson", username: "rafa" }],
  topics: [{ id: 1, name: "Tech", slug: "tech" }],
  project: null,
  content: {
    root: {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [{ type: "text", text: "word ".repeat(900) }],
        },
      ],
    },
  },
} as unknown as Post;

describe("long-form reading and print contracts", () => {
  describe("1. print sheet", () => {
    const globalsPrint = extractAtRule(globalsCss, "@media print");
    const prosePrint = extractAtRule(proseCss, "@media print");

    it("resets woodcut, gilt-on-ink and logo-mat tokens in print regardless of theme", () => {
      expect(globalsPrint).toContain("--woodcut-ink:");
      expect(globalsPrint).toContain("--gilt-on-ink:");
      expect(globalsPrint).toContain("--logo-mat:");
      expect(prosePrint).toContain(".dark .content-prose--article");
    });

    it("extends prose.css @media print with reading measure and hidden screen-only controls", () => {
      expect(prosePrint).toContain(".skip-link");
      expect(prosePrint).toContain(".hero-back-link");
      expect(prosePrint).toContain(".post-colophon-actions");
      expect(prosePrint).toContain(".print-hide");
      expect(prosePrint).toContain(".crest-frame");
      expect(prosePrint).toContain(".site-grid");
      expect(prosePrint).toContain("--prose-measure");
      expect(prosePrint).toContain(".embed-screen");
      expect(prosePrint).toContain(".embed-print");
    });

    it("marks related posts cards as print-hidden and gives YouTube embeds a print title + URL", () => {
      const relatedHtml = renderToStaticMarkup(
        <GridCardRelatedPosts posts={[samplePost as unknown as PostSummary]} />
      );
      expect(relatedHtml).toContain("print-hide");

      const ytHtml = renderToStaticMarkup(
        <YouTubeBlock
          blockType="youtube"
          caption={
            {
              root: {
                type: "root",
                children: [
                  {
                    type: "paragraph",
                    children: [
                      { type: "text", text: "Payload pivot to Next.js" },
                    ],
                  },
                ],
              },
            } as never
          }
          id="yt-1"
          videoId="jCMU4qw6LqI"
        />
      );
      expect(ytHtml).toContain("embed-screen");
      expect(ytHtml).toContain("embed-print");
      expect(ytHtml).toContain("https://www.youtube.com/watch?v=jCMU4qw6LqI");
      expect(ytHtml).toContain("Payload pivot to Next.js");
    });
  });

  describe("2. sticky left column on long-form detail pages", () => {
    it("makes post, case-study and doc rails follow the reader at g2+/g3+ and stay static in print", () => {
      expect(gridCss).toMatch(CASE_STUDY_STICKY_RE);
      expect(gridCss).toMatch(POST_RAIL_STICKY_RE);
      expect(gridCss).toMatch(DOC_RAIL_STICKY_RE);
      const prosePrint = extractAtRule(proseCss, "@media print");
      expect(prosePrint).toContain("position: static");

      const postPage = read(path.join(FRONTEND, "posts/[slug]/page.tsx"));
      expect(postPage.indexOf("<GridCardTableOfContents")).toBeLessThan(
        postPage.indexOf('id="post-article-body"')
      );
      expect(postPage).toContain("data-has-contents=");
    });
  });

  describe("3. phone post hero meta", () => {
    it("gives the back link its own row separate from the eyebrow run", () => {
      const html = renderToStaticMarkup(<GridCardHero post={samplePost} />);
      // Back link must not sit in a single horizontal justify-between row with HeroEyebrow.
      expect(html).not.toMatch(HERO_ROW_BETWEEN_RE);
      expect(html).toContain("hero-back-link");
      expect(html).toContain("eyebrow-list");
    });
  });

  describe("4. YouTube facade poster and fallback plate", () => {
    it("loads YouTube posters directly from i.ytimg.com and allows i.ytimg.com in next.config", () => {
      expect(nextConfig).toContain("i.ytimg.com");
      expect(nextConfig).toMatch(IMG_SRC_YTIMG_RE);

      const html = renderToStaticMarkup(
        <YouTubePlayer title="Payload Keynote" videoId="jCMU4qw6LqI" />
      );
      expect(html).toContain(
        "https://i.ytimg.com/vi/jCMU4qw6LqI/maxresdefault.jpg"
      );
      expect(html).not.toContain("/_next/image");
    });
  });

  describe("5. archive card excerpts", () => {
    it("clamps card deks to two lines of plain text without ClampWords spans", () => {
      const html = renderToStaticMarkup(
        <GridCardCaptioned
          dek={samplePost.description}
          eyebrow={<span>article</span>}
          media={<div />}
          title={<h2 className="card-title">{samplePost.title}</h2>}
        />
      );
      const dekMarkup = html.match(CARD_DEK_MARKUP_RE)?.groups?.markup;
      expect(dekMarkup).toBe(samplePost.description);
      expect(dekMarkup).not.toContain("clamp-word");
      expect(cardsCss).toMatch(CARD_DEK_CLAMP_TWO_RE);
    });
  });

  describe("6. 404 metadata and ornamental numeral", () => {
    it("includes the site suffix in global-not-found metadata title", () => {
      const title =
        typeof globalNotFoundMetadata.title === "string"
          ? globalNotFoundMetadata.title
          : "";
      expect(title).toContain("| Lyóvson.com");
      expect(title).not.toBe("404: This page could not be found.");
    });

    it("sets the 404 numeral with the monumental display token", () => {
      expect(globalsCss).toMatch(MONUMENT_TOKEN_RE);
      const html = renderToStaticMarkup(<GridCardNotFound />);
      expect(html).toContain("type-monument");
    });
  });
});
