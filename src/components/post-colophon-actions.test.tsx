import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PostColophonActions } from "./post-colophon-actions";

const URL_ = "https://www.lyovson.com/posts/the-vercel-stack";
const TITLE = "The Vercel Stack & Why";
const HREF = /href="(?<href>[^"]+)"/gu;
const FEED_LABEL = />(?:RSS|Atom|JSON)</u;
const NEW_TAB = /target="_blank"/gu;

function hrefs(html: string) {
  return [...html.matchAll(HREF)].map((match) =>
    (match.groups?.href ?? "").replaceAll("&amp;", "&")
  );
}

describe("the end of an article", () => {
  const html = renderToStaticMarkup(
    <PostColophonActions title={TITLE} url={URL_} />
  );

  it("offers plain share-intent links in Rafa's order", () => {
    expect(hrefs(html)).toEqual([
      `https://x.com/intent/post?url=${encodeURIComponent(URL_)}&text=${encodeURIComponent(TITLE)}`,
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(URL_)}`,
      `mailto:?subject=${encodeURIComponent(TITLE)}&body=${encodeURIComponent(URL_)}`,
      "/contact#follow-and-feeds",
    ]);
    expect(html.indexOf("Copy link")).toBeLessThan(html.indexOf("Share on X"));
    expect(html).toContain(">LinkedIn<");
    expect(html).toContain(">Email<");
    expect(html).toContain(">Subscribe<");
    // The social sites open in a new tab and say so; email doesn't.
    expect(html.match(NEW_TAB)).toHaveLength(2);
    expect(html).not.toContain("<script");
  });

  it("leaves the feeds to the head, /contact and /about", () => {
    for (const feed of ["/feed.xml", "/atom.xml", "/feed.json"]) {
      expect(html).not.toContain(feed);
    }
    expect(html).not.toMatch(FEED_LABEL);
  });
});
