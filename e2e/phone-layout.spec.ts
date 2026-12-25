import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

// The phone layout's contract at 390×844: inner pages lead with their own
// title, nothing in a hero is clipped, the essay starts above its contents,
// short pages don't stretch, and archives carry a visible heading.

const PHONE = { width: 390, height: 844 };
// Rows part by --grid-row-gap: the gap and the legends' reach.
const ROW_GAP = 24;
const POST_PATH = /^\/posts\/[^/]+$/u;
const RESULT_COUNT = /result/u;

// Reduced motion: the first-load entrance would move cards mid-measure.
test.use({ reducedMotion: "reduce", viewport: PHONE });

async function postHrefs(page: Page): Promise<string[]> {
  await page.goto("/posts");
  const links = page.locator('main a[href^="/posts/"]');
  await expect(links.first()).toBeAttached();
  const all = await links.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("href") ?? "")
  );
  const hrefs = [...new Set(all.filter((href) => POST_PATH.test(href)))];
  expect(hrefs.length).toBeGreaterThan(0);
  return hrefs;
}

async function bottomOf(page: Page, selector: string): Promise<number> {
  await expect(page.locator(selector).first()).toBeVisible();
  const box = await page.locator(selector).first().boundingBox();
  expect(box, selector).not.toBeNull();
  return (box?.y ?? 0) + (box?.height ?? 0);
}

test("inner pages show their title on the first screen", async ({ page }) => {
  const [post] = await postHrefs(page);
  for (const [route, title] of [
    [post, "main h1"],
    ["/posts", "main h1"],
    ["/projects", "main h1"],
    ["/rafa", ".grid-slot-hero h2"],
  ] as const) {
    await page.goto(route);
    expect(await bottomOf(page, title), route).toBeLessThanOrEqual(
      PHONE.height
    );
  }
});

test("the home page keeps the full nav card", async ({ page }) => {
  await page.goto("/");
  await expect(
    page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Rafa", exact: true })
  ).toBeVisible();
  await expect(page.locator("#nav-compact-trigger")).toHaveCount(0);
});

test("the compact nav opens, closes on Escape and returns focus", async ({
  page,
}) => {
  const [post] = await postHrefs(page);
  await page.goto(post);
  const toggle = page.locator("#nav-compact-trigger");
  const posts = page.getByRole("link", { name: "Posts", exact: true });
  const rafa = page.getByRole("link", { name: "Rafa", exact: true });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAccessibleName("Menu");
  await expect(posts).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  // Open, the toggle says what it does next.
  await expect(toggle).toHaveAccessibleName("Close menu");
  await expect(toggle).toHaveText("Close");
  await expect(posts).toBeVisible();
  // Opening moves focus to the panel's first link; Escape brings it back.
  await expect(rafa).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAccessibleName("Menu");
  await expect(toggle).toBeFocused();
});

test("on a search page the compact toggle says it closes search", async ({
  page,
}) => {
  for (const route of ["/search?q=apple", "/rafa/search?q=apple"]) {
    await page.goto(route);
    const toggle = page.locator("#nav-compact-trigger");
    // Search holds the nav open, and the toggle closes the search field.
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle, route).toHaveAccessibleName("Close search");
    await expect(toggle).toHaveText("Close");
    await toggle.click();
    // The query and its results stay; the toggle is the menu's again.
    await expect(page).toHaveURL(
      (url) => `${url.pathname}${url.search}` === route
    );
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toHaveText("Menu");
  }
});

test("no hero clips its content", async ({ page }) => {
  for (const href of await postHrefs(page)) {
    await page.goto(href);
    const clipped = await page
      .locator(".grid-slot-hero .surface-panel")
      .evaluateAll((panels) =>
        panels
          .filter((panel) => panel.scrollHeight > panel.clientHeight + 1)
          .map((panel) => `${panel.scrollHeight}>${panel.clientHeight}`)
      );
    expect(clipped, href).toEqual([]);
  }
});

test("a post's contents are a closed disclosure above the essay", async ({
  page,
}) => {
  let checked = 0;
  for (const href of await postHrefs(page)) {
    await page.goto(href);
    if (
      (await page
        .locator("#post-article-body .content-prose :is(h2, h3)")
        .count()) < 3
    ) {
      continue;
    }
    // The rail card is for g2 up; here the contents wait in the disclosure.
    await expect(
      page.locator('.grid-slot-post-rail nav[aria-label="Table of contents"]')
    ).toBeHidden();
    const details = page.locator("#post-article-body details", {
      has: page.locator('nav[aria-label="Table of contents"]'),
    });
    await expect(details).toHaveCount(1);
    // Measured once streamed in: until React swaps it in, the markup waits
    // in a hidden container with no boxes.
    await expect(details.locator("summary")).toBeVisible();
    expect(
      await details.evaluate((el) => (el as HTMLDetailsElement).open)
    ).toBe(false);
    const essay = await page
      .locator("#post-article-body .content-prose > *")
      .first()
      .boundingBox();
    const summary = await details.locator("summary").boundingBox();
    expect(summary?.y ?? 0).toBeLessThan(essay?.y ?? 0);
    checked++;
    break;
  }
  expect(checked).toBe(1);
});

test("short pages start right under the nav", async ({ page }) => {
  for (const route of ["/am", "/topics", "/no-such-page-for-layout"]) {
    await page.goto(route);
    const navBottom = await bottomOf(page, 'nav[aria-label="Main navigation"]');
    const card = await page.locator("main .grid-card").first().boundingBox();
    expect((card?.y ?? 0) - navBottom, route).toBeLessThanOrEqual(ROW_GAP + 1);
  }
});

test("archives and search show their heading and count", async ({ page }) => {
  for (const route of ["/posts", "/projects"]) {
    await page.goto(route);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toBeVisible();
  }
  await page.goto("/search?q=apple");
  await expect(page.locator("h1")).toBeVisible();
  await expect(
    page.getByRole("status").filter({ hasText: RESULT_COUNT })
  ).toBeVisible();
});

test("a nav link fills its whole tile", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const link = page.getByRole("link", { name: "Posts", exact: true });
  await expect(link).toBeVisible();
  const linkBox = await link.boundingBox();
  const tileBox = await link
    .locator("xpath=ancestor::section[1]")
    .boundingBox();
  for (const key of ["x", "y", "width", "height"] as const) {
    expect(
      Math.abs((linkBox?.[key] ?? 0) - (tileBox?.[key] ?? 0)),
      key
    ).toBeLessThanOrEqual(1);
  }
});

test("the open compact nav reaches home and both people", async ({ page }) => {
  const [post] = await postHrefs(page);
  for (const route of [post, "/projects", "/rafa/bio", "/jess/contact"]) {
    await page.goto(route);
    const toggle = page.locator("#nav-compact-trigger");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const nav = page.getByRole("navigation", { name: "Main navigation" });
    // The crest counts: on a person's pages it leads to that person's page.
    for (const href of ["/", "/rafa", "/jess"]) {
      const visible = await nav
        .locator(`a[href="${href}"]`)
        .evaluateAll((links) => links.some((link) => link.checkVisibility()));
      expect(visible, `${route} → ${href}`).toBe(true);
    }
  }
});
