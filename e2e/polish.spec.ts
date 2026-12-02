import { expect, test } from "@playwright/test";

// The final polish pass, measured: rail titles wrap rather than cut, a
// rail's date never clips, captioned titles share a line across a row, a
// pulled quote keeps the text measure, the project hero is set like the
// other heroes, and print keeps the masthead without the buttons.

const DESKTOP = { width: 1300, height: 900 };
const HERO = ".grid-slot-hero:not(.surface-card-loading)";
const HERO_TITLE = /type-hero-title/u;
const ROLE = /^Concept, design, engineering/u;

test("rail titles wrap to two lines instead of cutting mid-word", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await page.goto("/");
  const titles = page.locator(".grid-slot-activities-rail-below-lead h2");
  await expect(titles.first()).toBeVisible();
  const cut = await titles.evaluateAll((nodes) =>
    nodes.flatMap((node) => {
      const style = getComputedStyle(node);
      return style.textOverflow === "ellipsis" ||
        node.scrollWidth > node.clientWidth + 1
        ? [node.textContent]
        : [];
    })
  );
  expect(cut).toEqual([]);
});

test("a rail's date is never clipped on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const dates = page.locator(".grid-slot-activities-rail-below-lead time");
  await expect(dates.first()).toBeAttached();
  const clipped = await dates.evaluateAll((nodes) =>
    nodes.flatMap((node) =>
      node.scrollWidth > node.clientWidth + 1 ? [node.textContent] : []
    )
  );
  expect(clipped).toEqual([]);
});

test("captioned titles share a line across a row of cards", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await page.goto("/posts");
  const rows = await page
    .locator("main .grid-card--captioned")
    .evaluateAll((cards) => {
      const byRow = new Map<number, number[]>();
      for (const card of cards) {
        const top = Math.round(card.getBoundingClientRect().top);
        const title = card.querySelector(".card-title");
        if (title) {
          const list = byRow.get(top) ?? [];
          list.push(title.getBoundingClientRect().top);
          byRow.set(top, list);
        }
      }
      return [...byRow.values()].filter((tops) => tops.length > 1);
    });
  expect(rows.length).toBeGreaterThan(0);
  for (const tops of rows) {
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(1);
  }
});

test("a pulled quote keeps the essay's measure", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto("/posts/the-vercel-stack");
  const quote = page.locator("#post-article-body .surface-quote").first();
  await expect(quote).toBeVisible();
  const [box, paragraph] = await Promise.all([
    quote.boundingBox(),
    page.locator("#post-article-body .content-prose > p").first().boundingBox(),
  ]);
  expect(Math.abs((box?.x ?? 0) - (paragraph?.x ?? 0))).toBeLessThan(1);
  expect(Math.abs((box?.width ?? 0) - (paragraph?.width ?? 0))).toBeLessThan(1);
});

test("the project hero is set like the post and reference heroes", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await page.goto("/projects/avenews");
  const title = page.locator(`${HERO} .grid-hero-stage h2`);
  await expect(title).toBeVisible();
  expect(await title.evaluate((node) => getComputedStyle(node).textAlign)).toBe(
    "start"
  );
  await expect(title).toHaveClass(HERO_TITLE);
  // Its role stays in the hero itself, so a later page of the case study,
  // which has no Project card, still names it.
  await expect(
    page.locator(`${HERO} .grid-hero-stage`).getByText(ROLE)
  ).toBeVisible();
  const eyebrow = page.locator(`${HERO} .eyebrow-list`);
  await expect(eyebrow).toBeVisible();
  // Nothing in it is cut off at the stage's edge.
  expect(
    await eyebrow.evaluate(
      (list) =>
        [...list.querySelectorAll(".eyebrow-list-item")].filter(
          (item) => item.scrollWidth > item.clientWidth + 1
        ).length
    )
  ).toBe(0);
});

const YOUTUBE_WATCH_URL = /https:\/\/www\.youtube\.com\/watch\?v=/u;
const SITE_TITLE_SUFFIX = /\|\s*Lyóvson\.com$/u;

test("print keeps the masthead and drops the nav's buttons", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await page.goto("/");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".site-nav .crest-mark").first()).toBeVisible();
  await expect(page.locator(".site-nav .surface-nav-tile")).toHaveCount(3);
  for (const tile of await page.locator(".site-nav .surface-nav-tile").all()) {
    await expect(tile).toBeHidden();
  }
  await expect(page.locator(".site-nav .nav-theme-seal")).toBeHidden();
});

for (const theme of ["light", "dark"] as const) {
  test(`print formats an article at reading measure without screen chrome (${theme})`, async ({
    page,
  }) => {
    // Letter width (816px) is below g2 (840px): print must still use the page width.
    await page.setViewportSize({ width: 816, height: 1056 });
    await page.goto("/posts/the-vercel-stack");
    await page.evaluate((mode) => {
      document.documentElement.classList.toggle("dark", mode === "dark");
    }, theme);
    await page.emulateMedia({ media: "print" });

    await expect(page.locator(".site-nav .crest-mark").first()).toBeVisible();
    await expect(page.locator(".skip-link")).toBeHidden();
    await expect(page.locator(".hero-back-link")).toBeHidden();
    await expect(page.locator(".post-colophon-actions")).toBeHidden();
    await expect(page.locator(".print-hide").first()).toBeHidden();
    await expect(page.locator(".crest-frame").first()).toBeHidden();

    // Reading measure spans the printed page rather than a 338px 400px-track column.
    const paragraph = page
      .locator("#post-article-body .content-prose > p")
      .first();
    const box = await paragraph.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(500);

    // Woodcut initial resets to black ink in both light and dark themes.
    const initialTokens = await paragraph.evaluate((node) => {
      const style = getComputedStyle(node);
      return {
        block: style.getPropertyValue("--initial-block").trim(),
        ink: style.getPropertyValue("--woodcut-ink").trim(),
      };
    });
    expect(initialTokens.ink).toBe("black");
    expect(initialTokens.block).not.toContain("oklch");
    expect(initialTokens.block).not.toContain("lab(");

    // Interactive embeds hide and show their print title + URL block.
    const embedPrint = page
      .locator("#post-article-body .embed-print", {
        hasText: YOUTUBE_WATCH_URL,
      })
      .first();
    await expect(embedPrint).toBeVisible();
    await expect(
      page.locator("#post-article-body .embed-screen").first()
    ).toBeHidden();
  });
}

test("long-form detail pages keep the left rail beside the reader on desktop", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await page.goto("/posts/the-vercel-stack");
  await page.evaluate(() => window.scrollTo(0, 2400));
  const railCardTop = await page
    .locator(".grid-slot-post-rail > :last-child")
    .evaluate((node) => Math.round(node.getBoundingClientRect().top));
  expect(railCardTop).toBeGreaterThanOrEqual(0);
  expect(railCardTop).toBeLessThanOrEqual(40);
});

test("phone post hero keeps meta on one line and gives the back link its own row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/posts/the-vercel-stack");
  const items = page.locator(`${HERO} .eyebrow-list-item`);
  await expect(items.first()).toBeVisible();
  const tops = await items.evaluateAll((nodes) =>
    nodes.map((node) => Math.round(node.getBoundingClientRect().top))
  );
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(2);
  const backBox = await page.locator(`${HERO} .hero-back-link`).boundingBox();
  expect((backBox?.y ?? 0) + (backBox?.height ?? 0)).toBeLessThanOrEqual(
    Math.min(...tops) + 1
  );
});

test("404 uses the site title suffix and a monumental numeral", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await page.goto("/this-page-does-not-exist-check");
  await expect(page).toHaveTitle(SITE_TITLE_SUFFIX);
  const fontSize = await page
    .locator("h1")
    .evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));
  expect(fontSize).toBeGreaterThanOrEqual(56);
});

test("topic index cards share the topics evenly, at one pitch", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await page.goto("/topics");
  const cards = page.locator("main .topic-index");
  await expect(cards.first()).toBeVisible();
  const counts = await cards.evaluateAll((lists) =>
    lists.map((list) => list.children.length)
  );
  expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
  // Entries sit a quarter of a card apart in every card.
  const pitches = await cards.evaluateAll((lists) =>
    lists.flatMap((list) => {
      const tops = [...list.children].map(
        (entry) => entry.getBoundingClientRect().top
      );
      return tops.slice(1).map((top, index) => top - (tops[index] ?? 0));
    })
  );
  expect(Math.max(...pitches) - Math.min(...pitches)).toBeLessThan(1);
});
