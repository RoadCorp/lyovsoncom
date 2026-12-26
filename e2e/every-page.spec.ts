import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

// The every-page pass: no holes beside the nav on a document page, the
// topics set as an index with their counts, Jess's voice visible as her
// italic, every nav tile's icon in one colour, and the masthead's focus
// ring drawn where its panel doesn't cut it away.

const NAV = ".site-content > .grid-slot-nav";
const GAP_TOLERANCE = 1.5;
const POST_COUNT = /^[1-9]\d* posts?$/u;

test.use({ reducedMotion: "reduce", viewport: { width: 1300, height: 900 } });

interface Box {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

function gridGap(page: Page) {
  return page.evaluate(() =>
    Number.parseFloat(
      getComputedStyle(document.querySelector(".site-grid") as Element).rowGap
    )
  );
}

test("/ai-docs leaves no holes beside or under the nav at g3", async ({
  page,
}) => {
  await page.goto("/ai-docs");
  const nav = await page.locator(NAV).first().boundingBox();
  expect(nav).not.toBeNull();
  const gap = await gridGap(page);
  const cards: Box[] = await page
    .locator(
      ".site-content > main > .grid-card, .site-content > main > div > .grid-card"
    )
    .evaluateAll((elements) =>
      elements.map((element) => {
        const { bottom, left, right, top } = element.getBoundingClientRect();
        return { bottom, left, right, top };
      })
    );
  const navBox = nav as NonNullable<typeof nav>;
  const navBottom = navBox.y + navBox.height;
  const navRight = navBox.x + navBox.width;

  // Beside the nav: a card that starts level with it and ends level with it.
  const beside = cards.filter(
    (card) => card.left > navRight && Math.abs(card.top - navBox.y) < 1
  );
  expect(beside.length).toBeGreaterThan(0);
  for (const card of beside) {
    expect(Math.abs(card.bottom - navBottom)).toBeLessThan(GAP_TOLERANCE);
  }

  // Under the nav: a card one gap below it.
  const under = cards.filter(
    (card) =>
      card.left < navRight &&
      Math.abs(card.top - (navBottom + gap)) < GAP_TOLERANCE
  );
  expect(under.length).toBeGreaterThan(0);

  // Beside the nav's column, the next card follows the first one gap on.
  const besideBottom = Math.max(...beside.map((card) => card.bottom));
  const next = cards.filter(
    (card) =>
      card.left > navRight &&
      Math.abs(card.top - (besideBottom + gap)) < GAP_TOLERANCE
  );
  expect(next.length).toBeGreaterThan(0);
});

test("/topics is an index: a title plate, then every topic with its count", async ({
  page,
}) => {
  await page.goto("/topics");
  await expect(page.locator(".surface-plate h1")).toHaveText("Topics");
  const entries = page.locator(".topic-index-entry");
  await expect(entries.first()).toBeVisible();
  const counts = await entries.evaluateAll((elements) =>
    elements.map((entry) => {
      const count = entry.querySelector(".topic-index-count");
      const box = count?.getBoundingClientRect();
      return {
        text: count?.textContent?.trim() ?? "",
        visible: Boolean(box && box.width > 0 && box.height > 0),
      };
    })
  );
  expect(counts.length).toBeGreaterThan(1);
  for (const count of counts) {
    expect(count.visible).toBe(true);
    expect(count.text).toMatch(POST_COUNT);
  }
});

test("Jess's name and intro are set in her italic", async ({ page }) => {
  await page.goto("/jess");
  const hero = page.locator(".grid-slot-hero:not(.surface-card-loading)");
  const name = hero.locator("h2").first();
  await expect(name).toBeVisible();
  const style = await name.evaluate((element) => {
    const computed = getComputedStyle(element);
    return { family: computed.fontFamily, style: computed.fontStyle };
  });
  expect(style.style).toBe("italic");
  expect(style.family).toContain("Newsreader");
});

for (const theme of ["light", "dark"] as const) {
  test(`every nav tile's icon takes one colour (${theme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/about");
    await page.locator("#nav-menu-trigger").click();
    await expect(page.locator("#nav-search-trigger")).toBeVisible();
    const colours = await page
      .locator(".grid-slot-nav .surface-nav-tile .nav-tile-content svg")
      .evaluateAll((icons) =>
        icons.map((icon) => ({
          colour: getComputedStyle(icon).color,
          tile: icon.closest(".surface-nav-tile")?.textContent?.trim() ?? "",
        }))
      );
    // Posts, Activities, Now, Projects, Topics, References, About, Search, Theme.
    expect(colours.length).toBeGreaterThanOrEqual(9);
    const search = colours.find((icon) => icon.tile.includes("Search"));
    expect(search).toBeDefined();
    expect(new Set(colours.map((icon) => icon.colour))).toEqual(
      new Set([colours[0]?.colour])
    );
  });
}

test("the masthead's focus ring is not clipped by its panel", async ({
  page,
}) => {
  await page.goto("/about");
  const masthead = page.locator(".surface-nav-stage > .ui-crest-link").first();
  await expect(masthead).toBeVisible();
  // Keyboard focus, so :focus-visible draws the ring: the skip link, then
  // the masthead.
  for (let press = 0; press < 4; press++) {
    await page.keyboard.press("Tab");
    if (
      await masthead.evaluate((element) => element === document.activeElement)
    ) {
      break;
    }
  }
  await expect(masthead).toBeFocused();
  const clipped = await masthead.evaluate((element) => {
    const style = getComputedStyle(element);
    const width = Number.parseFloat(style.outlineWidth);
    const offset = Number.parseFloat(style.outlineOffset);
    const reach = width + offset;
    const rect = element.getBoundingClientRect();
    const ring = {
      bottom: rect.bottom + reach,
      left: rect.left - reach,
      right: rect.right + reach,
      top: rect.top - reach,
    };
    const cuts: string[] = [];
    for (
      let parent = element.parentElement;
      parent;
      parent = parent.parentElement
    ) {
      const overflow = getComputedStyle(parent).overflow;
      if (overflow === "visible") {
        continue;
      }
      const box = parent.getBoundingClientRect();
      if (
        ring.left < box.left ||
        ring.top < box.top ||
        ring.right > box.right ||
        ring.bottom > box.bottom
      ) {
        cuts.push(parent.className);
      }
    }
    return { cuts, style: style.outlineStyle, width };
  });
  expect(clipped.style).toBe("solid");
  expect(clipped.width).toBeGreaterThan(0);
  expect(clipped.cuts).toEqual([]);
});
