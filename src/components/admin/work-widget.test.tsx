import type { WidgetServerProps } from "payload";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it as test, vi } from "vitest";
import { WorkWidget } from "./work-widget";

test("lists each document's latest version, as the signed-in editor", async () => {
  const find = vi.fn(({ collection }: { collection: string }) =>
    Promise.resolve({
      docs:
        collection === "posts"
          ? [
              {
                id: 7,
                title: "Half an essay",
                updatedAt: "2026-12-26T09:00:00Z",
              },
            ]
          : [],
    })
  );
  const user = { id: 1 };
  const html = renderToStaticMarkup(
    await WorkWidget({
      req: { payload: { config: { routes: { admin: "/admin" } }, find }, user },
    } as unknown as WidgetServerProps)
  );

  // Without `draft`, a post started in the admin has no title until published.
  for (const [query] of find.mock.calls) {
    expect(query).toMatchObject({ draft: true, overrideAccess: false, user });
  }
  expect(html).toContain('href="/admin/collections/posts/7"');
  expect(html).toContain("Half an essay");
  expect(html).toContain("26 Dec 2026");
  expect(html).toContain("Nothing on the go.");
});
