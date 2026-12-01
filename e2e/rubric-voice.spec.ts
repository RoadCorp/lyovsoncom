import type { Locator, Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

// Topic tags are rubrics: a hairline frame on no fill, the topic's colour
// kept only on the jewel before the name. A person's own voice sets their
// profile card and bio, never the listings in their section. A lead's
// byline is the square cards' caption byline, with no icons.

const STRESS_POST = "/posts/audit-stress-long-title-no-image";
const LEAD = "main article.grid-card--crest";
// The streamed page swaps its loading skeleton for the hero.
const HERO = ".grid-slot-hero:not(.surface-card-loading)";

test.use({ reducedMotion: "reduce", viewport: { width: 1300, height: 900 } });

/** Font family lists compared without quotes or spaces. */
function family(value: string) {
  return value.replace(/["'\s]/gu, "");
}

async function tokenFamily(page: Page, token: string) {
  return family(
    await page.evaluate(
      (name) =>
        getComputedStyle(document.documentElement).getPropertyValue(name),
      token
    )
  );
}

async function fontOf(locator: Locator) {
  return family(
    await locator.evaluate((element) => getComputedStyle(element).fontFamily)
  );
}

for (const theme of ["light", "dark"] as const) {
  test(`topic tags carry no hue fill; the hue is the jewel's (${theme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto(STRESS_POST);
    const tags = page.locator(`${HERO} a[href^="/topics/"] > span`);
    await expect(tags.first()).toBeVisible();
    const drawn = await tags.evaluateAll((elements) =>
      elements.map((tag) => {
        const style = getComputedStyle(tag);
        const jewel = tag.querySelector("svg");
        return {
          background: style.backgroundColor,
          border: Number.parseFloat(style.borderTopWidth),
          jewel: jewel ? getComputedStyle(jewel).color : null,
        };
      })
    );
    expect(drawn.length).toBeGreaterThan(1);
    for (const tag of drawn) {
      expect(tag.background).toBe("rgba(0, 0, 0, 0)");
      expect(tag.border).toBeGreaterThanOrEqual(1);
      expect(tag.jewel).not.toBeNull();
    }
    // The stress post's topics have different colours, and so do the jewels.
    expect(new Set(drawn.map((tag) => tag.jewel)).size).toBeGreaterThan(1);
  });
}

test("/rafa sets listings in the house type and the profile in his voice", async ({
  page,
}) => {
  await page.goto("/posts");
  const houseTitle = await fontOf(page.locator("main .card-title").first());

  await page.goto("/rafa");
  const mono = await tokenFamily(page, "--font-mono");
  expect(await fontOf(page.locator(`${HERO} h2`).first())).toBe(mono);
  const titles = page.locator("main .card-title");
  await expect(titles.first()).toBeVisible();
  const fonts = await titles.evaluateAll((elements) =>
    elements.map((element) =>
      getComputedStyle(element).fontFamily.replace(/["'\s]/gu, "")
    )
  );
  expect(fonts.length).toBeGreaterThan(1);
  expect(new Set(fonts)).toEqual(new Set([houseTitle]));

  // His bio keeps his voice.
  await page.goto("/rafa/bio");
  expect(await fontOf(page.locator(".content-prose").first())).toBe(mono);
});

for (const route of ["/activities", "/posts"]) {
  test(`the lead's byline on ${route} has no icons`, async ({ page }) => {
    await page.goto(route);
    const footer = page.locator(`${LEAD} footer`).first();
    await expect(footer).toBeVisible();
    // Only the activity's seal and the tags' jewels are marks.
    const icons = await footer.evaluate(
      (element) =>
        [...element.querySelectorAll("svg")].filter(
          (svg) => !svg.closest(".activity-seal-ring, a[href^='/topics/']")
        ).length
    );
    expect(icons).toBe(0);
  });
}

test("a long tool name wraps inside its stack tag", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/projects/audit-stress-case-study");
  const tag = page
    .locator('a[aria-label$="website (opens in a new tab)"] > span')
    .first();
  await expect(tag).toBeVisible();
  // The longest known tool name, set in the stack card's narrowest cell.
  const spill = await tag.evaluate((element) => {
    const label = element.lastElementChild as HTMLElement;
    label.textContent = "Vercel AI Gateway";
    const frame = element.getBoundingClientRect();
    const text = label.getBoundingClientRect();
    return Math.max(text.right - frame.right, frame.left - text.left);
  });
  expect(spill).toBeLessThanOrEqual(0);
});
