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
