import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Reference } from "@/payload-types";
import { GridCardReferences } from "./grid-card-references";

const CREDIT = "Public domain · Vercel, via Wikimedia Commons";
const SUMMARY_ONE_LINE =
  /class="[^"]*\breference-row-summary\b[^"]*\bline-clamp-1\b[^"]*"/u;

const vercel = {
  id: 7,
  slug: "vercel",
  title: "Vercel",
  type: "organization",
  year: 2015,
  description: "The cloud platform behind Next.js.",
  image: {
    id: 70,
    url: "https://example.public.blob.vercel-storage.com/vercel.png",
    width: 600,
    height: 200,
    alt: "Vercel logo",
    credit: CREDIT,
  },
} as unknown as Reference;

describe("a post's reference rows", () => {
  it("say what the reference is, and leave the picture's credit to its page", () => {
    const html = renderToStaticMarkup(
      <GridCardReferences references={[vercel]} />
    );
    expect(html).not.toContain("Wikimedia Commons");
    expect(html).toContain("The cloud platform behind Next.js.");
  });

  it("prefer the page's own note on a reference to its summary", () => {
    const html = renderToStaticMarkup(
      <GridCardReferences notes={{ 7: "Host" }} references={[vercel]} />
    );
    expect(html).toContain("Host");
    expect(html).not.toContain("The cloud platform behind Next.js.");
  });

  it("clamps reference row summaries to one line so the type rubric pill stays clear of the bottom border", () => {
    const html = renderToStaticMarkup(
      <GridCardReferences references={[vercel]} />
    );
    expect(html).toMatch(SUMMARY_ONE_LINE);
  });
});
