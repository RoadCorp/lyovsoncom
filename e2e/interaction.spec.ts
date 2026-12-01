import fs from "node:fs";
import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

// How the site answers focus, touch, scroll and repeat visits, measured in
// the browser: focus is the gilt outline, a tap leaves no hover behind, the
// reading progress is CSS-driven and the card entrance plays once a visit.

const POST_ROUTE = /^\/posts\/(?!page\/)[^/]+$/u;
const prerenders = JSON.parse(
  fs.readFileSync(".next/prerender-manifest.json", "utf8")
).routes as Record<string, unknown>;
const posts = Object.keys(prerenders).filter((route) => POST_ROUTE.test(route));

async function useTheme(page: Page, theme: "light" | "dark") {
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript((value) => {
    localStorage.setItem("theme", value);
  }, theme);
}

/** The computed colour a token resolves to on this page. */
function tokenColour(page: Page, token: string) {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, token);
}

/** Focus the first match and read its outline: one solid ring, 2px+. */
async function focusRing(page: Page, selector: string) {
  const target = page.locator(selector).first();
  // Visible, not just attached: streamed markup waits in a hidden container
  // until React swaps it in, and nothing there can take focus.
  await expect(target, selector).toBeVisible();
  await target.evaluate((element: HTMLElement) =>
    element.focus({ focusVisible: true } as FocusOptions)
  );
  const ring = await target.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      focusVisible: element.matches(":focus-visible"),
      style: style.outlineStyle,
      width: Number.parseFloat(style.outlineWidth),
      colour: style.outlineColor,
      shadow: style.boxShadow,
    };
  });
  expect(ring.focusVisible, selector).toBe(true);
  expect(ring.style, selector).toBe("solid");
  expect(ring.width, selector).toBeGreaterThanOrEqual(2);
  return ring;
}

async function expectGiltFocus(page: Page, selector: string) {
  const ring = await focusRing(page, selector);
  expect(ring.colour, selector).toBe(await tokenColour(page, "--gilt"));
  expect(ring.shadow, `${selector} draws no second ring`).toBe("none");
}

for (const theme of ["light", "dark"] as const) {
  test(`focus is one gilt outline on cards, pills and pagination (${theme})`, async ({
    page,
  }) => {
    await useTheme(page, theme);
    await page.goto("/posts");
    expect(await tokenColour(page, "--gilt")).not.toBe("");
    await expectGiltFocus(page, ".surface-title-stage a");
    await expectGiltFocus(page, 'a[aria-label^="View posts about"]');
    await page.goto("/activities");
    await expectGiltFocus(page, '[aria-label="Pagination"] a');
  });

  // The compact masthead link is itself a burgundy plate; its ring is drawn
  // outside it, on the card, so it must keep the page's gilt, not the gold
  // the plate gives what sits inside it.
  test(`the compact masthead link keeps the gilt ring (${theme})`, async ({
    page,
  }) => {
    await useTheme(page, theme);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/posts");
    // The link is a well panel too; its inset shadow is the well's own.
    const ring = await focusRing(page, ".site-nav-bar-home");
    expect(ring.colour).toBe(await tokenColour(page, "--gilt"));
  });
}

test("a tapped link keeps no hover state on a touch screen", async ({
  baseURL,
  browser,
}) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  expect(posts.length).toBeGreaterThan(0);
  for (const route of posts) {
    await page.goto(route);
    if ((await page.locator(".content-prose a[href^='http']").count()) > 0) {
      break;
    }
  }
  const link = page.locator(".content-prose a[href^='http']").first();
  await link.scrollIntoViewIfNeeded();
  // Keep the tap from leaving the page.
  await page.evaluate(() =>
    document.addEventListener("click", (event) => event.preventDefault(), {
      capture: true,
    })
  );
  const look = () =>
    link.evaluate((element) => {
      const style = getComputedStyle(element);
      return [
        style.textDecorationThickness,
        style.textDecorationColor,
        style.color,
      ].join(" ");
    });
  const before = await look();
  await link.tap();
  await page.waitForTimeout(400);
  expect(await look()).toBe(before);
  await context.close();
});

test("reading progress follows the scroll without script", async ({ page }) => {
  await page.goto(posts[0] as string);
  const bar = page.locator(".reading-progress-bar");
  await expect(bar).toBeAttached();
  const scale = () =>
    bar.evaluate((element) => {
      const { scale: value, transform } = getComputedStyle(element);
      return `${value} ${transform}`;
    });
  await page.evaluate(() => {
    const target = document.querySelector(".reading-progress-bar");
    (window as unknown as { mutations: number }).mutations = 0;
    new MutationObserver((records) => {
      (window as unknown as { mutations: number }).mutations += records.length;
    }).observe(target as Node, { attributes: true, subtree: true });
  });
  const top = await scale();
  await page.mouse.wheel(0, 1600);
  await page.waitForTimeout(400);
  expect(await scale()).not.toBe(top);
  expect(
    await page.evaluate(
      () => (window as unknown as { mutations: number }).mutations
    )
  ).toBe(0);
});

test("the card entrance plays once a visit", async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("entrances-seen", "0");
    document.addEventListener("animationstart", (event) => {
      if (event.animationName === "entrance-rise") {
        sessionStorage.setItem(
          "entrances-seen",
          String(Number(sessionStorage.getItem("entrances-seen")) + 1)
        );
      }
    });
  });
  const seen = () =>
    page.evaluate(() => Number(sessionStorage.getItem("entrances-seen")));
  await page.goto("/");
  await expect.poll(seen).toBeGreaterThan(0);
  await expect(page.locator("html")).toHaveAttribute("data-entered", "");
  await page.reload();
  await expect(page.locator("main article").first()).toBeVisible();
  // Give a would-be entrance time to start.
  await page.waitForTimeout(500);
  expect(await seen()).toBe(0);
});
