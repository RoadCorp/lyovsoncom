import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const NON_WHITESPACE = /\S/u;

const frontend = path.join(process.cwd(), "src/app/(frontend)");
const prerenders = JSON.parse(
  fs.readFileSync(".next/prerender-manifest.json", "utf8")
).routes as Record<string, { srcRoute?: string }>;
const patterns = fs
  .readdirSync(frontend, { recursive: true })
  .filter(
    (file) =>
      typeof file === "string" &&
      (file === "page.tsx" || file.endsWith("/page.tsx"))
  )
  .map((file) => {
    const directory = path.dirname(String(file));
    return directory === "." ? "/" : `/${directory}`;
  });

for (const pattern of patterns) {
  if (pattern === "/playground") {
    continue;
  }
  const fixture = pattern.includes("[")
    ? Object.keys(prerenders).find(
        (route) =>
          prerenders[route].srcRoute === pattern &&
          !route.includes("placeholder")
      ) ||
      Object.keys(prerenders)
        .find((route) => prerenders[route].srcRoute === pattern)
        ?.replace("__placeholder__", "1")
    : pattern;
  test(`direct load: ${pattern}`, async ({ page }) => {
    expect(
      fixture,
      `No published build fixture covers ${pattern}`
    ).toBeTruthy();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(fixture || "/");
    expect(response?.status()).toBeLessThan(400);
    await expect(
      page.getByRole("navigation", { name: "Main navigation" })
    ).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Application error");
    await expect(page).toHaveTitle(NON_WHITESPACE);
    expect(errors).toEqual([]);
  });
}

test("unpublished and invalid destinations return missing-page metadata", async ({
  page,
}) => {
  await page.goto("/posts/codex-unpublished-fixture-does-not-exist");
  await expect(
    page.locator('meta[name="robots"][content*="noindex"]').first()
  ).toBeAttached();
  await expect(
    page.getByRole("navigation", { name: "Main navigation" })
  ).toBeVisible();
});

test("protected playground redirects anonymous visitors to admin", async ({
  page,
}) => {
  await page.route("**/admin**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<title>Admin destination</title>",
    })
  );
  await page.goto("/playground");
  await expect(page).toHaveURL((url) => url.pathname === "/admin");
});

test("repeated search parameters use the first value without crashing", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const route of ["/search", "/rafa/search"]) {
    await page.goto(`${route}?q=&q=ignored`);
    await expect(
      page.getByRole("heading", { name: "Search the Site", exact: true })
    ).toBeVisible();
    expect(await page.title()).not.toContain("ignored");
  }
  expect(errors).toEqual([]);
});

const CREST_ORNAMENTS = ".crest-knot, .crest-clasp, .crest-jewel";
const POST_ROUTE = /^\/posts\/(?!page\/)[^/]+$/u;

for (const width of [1440, 390]) {
  test(`the crest frame's ornaments never cover the lead card's content at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    const post = Object.keys(prerenders).find((route) =>
      POST_ROUTE.test(route)
    );
    for (const route of ["/", "/projects", "/rafa", post || "/posts"]) {
      await page.goto(route);
      const card = page.locator(".grid-card--crest").first();
      await expect(card).toBeVisible();
      const overlaps = await card.evaluate((element, selector) => {
        const frame = element.querySelector(".crest-frame");
        const ornaments = [...element.querySelectorAll(selector)].map((node) =>
          node.getBoundingClientRect()
        );
        // A picture's mat is decorative and clipped to its frame.
        const content = [...element.querySelectorAll("*")]
          .filter(
            (node) => !(frame?.contains(node) || node.matches(".media-mat"))
          )
          .map((node) => node.getBoundingClientRect())
          .filter((box) => box.width > 0 && box.height > 0);
        return ornaments.flatMap((o) =>
          content
            .filter(
              (c) =>
                Math.min(o.right, c.right) - Math.max(o.left, c.left) > 0.01 &&
                Math.min(o.bottom, c.bottom) - Math.max(o.top, c.top) > 0.01
            )
            .map((c) => [o.toJSON(), c.toJSON()])
        );
      }, CREST_ORNAMENTS);
      expect(overlaps, route).toEqual([]);
    }
  });
}
