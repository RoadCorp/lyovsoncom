import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Pagination } from "./index";

const LINK_RE = /<a\b[^>]*>[\s\S]*?<\/a>/gu;

function renderLinks(page: number, totalPages: number) {
  const html = renderToStaticMarkup(
    <Pagination
      getPageHref={(pageNumber) => `/posts/page/${pageNumber}`}
      page={page}
      totalPages={totalPages}
    />
  );
  return html.match(LINK_RE) ?? [];
}

function linkLabelled(links: string[], label: string) {
  return links.find((link) => link.includes(`aria-label="${label}"`));
}

describe("Pagination controls", () => {
  it("leads to the newer and older pages", () => {
    const links = renderLinks(10, 20);
    const newer = links.find((link) => link.includes("Newer"));
    const older = links.find((link) => link.includes("Older"));

    expect(newer).toContain('href="/posts/page/9"');
    expect(newer).toContain('rel="prev"');
    expect(older).toContain('href="/posts/page/11"');
    expect(older).toContain('rel="next"');
  });

  it("offers no newer page on the first and no older one on the last", () => {
    expect(renderLinks(1, 20).some((link) => link.includes("Newer"))).toBe(
      false
    );
    expect(renderLinks(20, 20).some((link) => link.includes("Older"))).toBe(
      false
    );
  });

  it("keeps the first and last pages in reach of a long archive", () => {
    const links = renderLinks(10, 20);
    for (const page of [1, 9, 11, 20]) {
      expect(linkLabelled(links, `Page ${page}`)).toBeDefined();
    }
    expect(linkLabelled(links, "Page 5")).toBeUndefined();
  });

  it("leaves no empty bordered wells when totalPages is small and shows a Page X of Y rubric", () => {
    const html = renderToStaticMarkup(
      <Pagination
        getPageHref={(pageNumber) => `/activities/page/${pageNumber}`}
        page={1}
        totalPages={4}
      />
    );
    const emptySections = html.match(/<section\b[^>]*>\s*<\/section>/gu) ?? [];
    expect(emptySections).toHaveLength(0);
    expect(html).toContain("Page 1 of 4");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/activities/page/4"');
  });
});
