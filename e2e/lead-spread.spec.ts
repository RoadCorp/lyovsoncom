import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

// A listing opens on a two-wide spread: from g2 the lead item spans two
// grid units, one row high, in the crest frame; from g3 it sits beside the
// nav. Every cell of the opening rows is filled, and the lead's title is set
// whole, never clamped, at every width.

const LEAD = "main article.grid-card--crest";
const NAV = ".site-grid > .grid-slot-nav";
// --grid-gap
// Rows part by --grid-row-gap: the gap and the legends' reach.
const ROW_GAP = 24;
// Archives whose first item leads; the stress post (newest, longest title)
// leads home and /posts.
const LISTINGS = [
  "/",
  "/posts",
  "/activities/page/2",
  "/posts/type/article",
  "/activities",
  "/activities/type/listen",
  "/projects",
  "/topics/tech",
  "/search?q=design",
];
const WIDTHS = [
  { cols: 2, width: 900 },
  { cols: 3, width: 1300 },
  { cols: 4, width: 1700 },
  { cols: 5, width: 2150 },
];

test.use({ reducedMotion: "reduce" });

async function gridHoles(page: Page, rows: number): Promise<string[]> {
  return await page.locator(".site-grid").evaluate((grid, rowCount) => {
    const style = getComputedStyle(grid);
    const sizes = (value: string) => value.split(" ").map(Number.parseFloat);
    const gap = Number.parseFloat(style.rowGap);
    const box = grid.getBoundingClientRect();
    const columns = sizes(style.gridTemplateColumns);
    const rowSizes = sizes(style.gridTemplateRows).slice(0, rowCount);
    const left =
      box.left +
      (box.width -
        columns.reduce((a, b) => a + b, 0) -
        gap * (columns.length - 1)) /
        2;
    const top = box.top + Number.parseFloat(style.paddingTop);
    const items = [
      ...grid.children,
      ...(grid.querySelector("main")?.children ?? []),
    ]
      .filter((item) => getComputedStyle(item).display !== "contents")
      .map((item) => item.getBoundingClientRect())
      .filter((rect) => rect.width > 0 && rect.height > 0);
    // Empty cells in reading order; those after the last item are the
    // list's end, not holes.
    const cells: { filled: boolean; name: string }[] = [];
    let y = top;
    for (const [row, height] of rowSizes.entries()) {
      let x = left;
      for (const [column, width] of columns.entries()) {
        const cx = x + width / 2;
        const cy = y + Math.min(height, 40) / 2;
        cells.push({
          filled: items.some(
            (rect) =>
              rect.left <= cx &&
              rect.right >= cx &&
              rect.top <= cy &&
              rect.bottom >= cy
          ),
          name: `row ${row + 1} col ${column + 1}`,
        });
        x += width + gap;
      }
      y += height + gap;
    }
    const last = cells.findLastIndex((cell) => cell.filled);
    return cells
      .slice(0, last)
      .filter((cell) => !cell.filled)
      .map((cell) => cell.name);
  }, rows);
}

async function clampedTitle(page: Page) {
  return await page
    .locator(`${LEAD} h2`)
    .first()
    .evaluate((title) => ({
      clamp: getComputedStyle(title).webkitLineClamp,
      cut: title.scrollHeight > title.clientHeight + 1,
      text: title.textContent,
    }));
}

for (const { cols, width } of WIDTHS) {
  test(`the lead spans two units with no holes at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1200 });
    for (const route of LISTINGS) {
      await page.goto(route);
      // Paginated pages stream in behind a skeleton.
      await expect(page.locator(LEAD).first(), route).toBeVisible();
      const nav = await page.locator(NAV).boundingBox();
      const lead = await page.locator(LEAD).first().boundingBox();
      const unit = nav?.width ?? 0;
      // Two units and the gap between them; one unit high, like the nav.
      expect(lead?.width ?? 0, route).toBeGreaterThan(unit * 2);
      expect(lead?.width ?? 0, route).toBeLessThan(unit * 2 + 40);
      expect(
        Math.abs((lead?.height ?? 0) - (nav?.height ?? 0)),
        route
      ).toBeLessThan(2);
      // Beside the nav from g3; in the first full row, under it, at g2.
      const top =
        cols >= 3
          ? (nav?.y ?? 0)
          : (nav?.y ?? 0) + (nav?.height ?? 0) + ROW_GAP;
      expect(Math.abs((lead?.y ?? 0) - top), route).toBeLessThan(1);
      expect(await gridHoles(page, 3), route).toEqual([]);
      expect(await clampedTitle(page), route).toMatchObject({
        clamp: "none",
        cut: false,
      });
    }
  });
}

test("a phone's lead is a tall card: picture over its whole title", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of LISTINGS) {
    await page.goto(route);
    const lead = page.locator(LEAD).first();
    // A lead without a picture (the stress post) is set as type alone.
    const pictureAboveTitle = await lead.evaluate((card) => {
      const picture = card.querySelector(".grid-lead-media");
      const title = card.querySelector("h2");
      return (
        !picture ||
        (title !== null &&
          picture.getBoundingClientRect().bottom <=
            title.getBoundingClientRect().top)
      );
    });
    expect(pictureAboveTitle, route).toBe(true);
    expect(await clampedTitle(page), route).toMatchObject({
      clamp: "none",
      cut: false,
    });
  }
});

test("the stress post and the long book title lead whole", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await page.goto("/");
  expect((await clampedTitle(page)).text).toContain(
    "Clamp Their Text Gracefully"
  );
  await page.goto("/activities");
  // A portrait cover is mounted whole, never cropped to the spread.
  const cover = page.locator(`${LEAD} .grid-lead-media .media-image`).first();
  await expect(cover).toBeVisible();
  expect(await cover.evaluate((img) => getComputedStyle(img).objectFit)).toBe(
    "contain"
  );
});
