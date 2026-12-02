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
  it("pairs double chevrons with the first and last pages", () => {
    const links = renderLinks(10, 20);
    const first = linkLabelled(links, "Go to first page");
    const last = linkLabelled(links, "Go to last page");

    expect(first).toContain('href="/posts/page/1"');
    expect(first).toContain("lucide-chevrons-left");
    expect(last).toContain('href="/posts/page/20"');
    expect(last).toContain("lucide-chevrons-right");
  });

  it("disables both ends on their own boundary", () => {
    expect(
      linkLabelled(renderLinks(1, 20), "Go to first page")
    ).toBeUndefined();
    expect(
      linkLabelled(renderLinks(20, 20), "Go to last page")
    ).toBeUndefined();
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
