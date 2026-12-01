import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

// Heroes and lead cards: one padding in a hero's stage, so it keeps the
// 400px row when its text fits; an eyebrow never starts a line on a
// lozenge; an article's own standfirst is never cut; lead titles get the
// card's width; profile links share their row; the activities archive leads
// with its title and keeps its first entry on a phone's first screen; and
// every ledger label stays legible.

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const POST_PATH = /^\/posts\/[^/]+$/u;
const LAUREL = "/posts/laurel-the-woman-who-collects-worlds";
const MIN_TEXT_CONTRAST = 4.5;
// The streamed page swaps its loading skeleton for the hero.
const HERO = ".grid-slot-hero:not(.surface-card-loading)";
// The eyebrow's items, with or without the run that wraps them.
const EYEBROW_ITEMS =
  ":scope > :not(.eyebrow-list-items), :scope > .eyebrow-list-items > *";

test.use({ reducedMotion: "reduce", viewport: DESKTOP });

async function postHrefs(page: Page): Promise<string[]> {
  await page.goto("/posts");
  const links = page.locator('main a[href^="/posts/"]');
  await expect(links.first()).toBeAttached();
  const all = await links.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("href") ?? "")
  );
  return [...new Set(all.filter((href) => POST_PATH.test(href)))];
}

test("a post hero keeps the nav's row when its text fits", async ({ page }) => {
  await page.goto(LAUREL);
  const nav = await page.locator(".grid-slot-nav").boundingBox();
  const hero = await page.locator(HERO).boundingBox();
  expect(hero?.height ?? 0).toBeLessThanOrEqual((nav?.height ?? 0) + 1);
  // One padding: the stage's own inset; its content adds none.
  const doubled = await page
    .locator(`${HERO} .grid-hero-stage > *`)
    .evaluateAll((children) =>
      children.filter((child) => getComputedStyle(child).paddingLeft !== "0px")
    );
  expect(doubled).toHaveLength(0);
  const lines = await page
    .locator(`${HERO} .type-eyebrow`)
    .first()
    .evaluate(
      (eyebrow, selector) =>
        new Set(
          [...eyebrow.querySelectorAll(selector)].map((item) =>
            Math.round(item.getBoundingClientRect().y)
          )
        ).size,
      EYEBROW_ITEMS
    );
  expect(lines).toBe(1);
});

test("an eyebrow never starts a line on a lozenge", async ({ page }) => {
  // A phone's stage is narrow enough to wrap the eyebrow.
  await page.setViewportSize({ width: 320, height: 800 });
  for (const href of (await postHrefs(page)).slice(0, 6)) {
    await page.goto(href);
    const orphans = await page
      .locator(`${HERO} .type-eyebrow`)
      .first()
      .evaluate((list, selector) => {
        const edge = list.getBoundingClientRect().left;
        const firsts = new Map<number, Element>();
        for (const item of list.querySelectorAll(selector)) {
          const top = Math.round(item.getBoundingClientRect().top);
          if (!firsts.has(top)) {
            firsts.set(top, item);
          }
        }
        // The lozenge leading each line sits wholly past the clipped edge.
        return [...firsts.values()]
          .map((item) => item.querySelector("svg")?.getBoundingClientRect())
          .filter((mark) => mark && mark.right > edge + 0.5).length;
      }, EYEBROW_ITEMS);
    expect(orphans, href).toBe(0);
  }
});

test("an article's standfirst is never cut", async ({ page }) => {
  const hrefs = await postHrefs(page);
  for (const href of [
    "/posts/the-vercel-stack",
    "/posts/bye-bye-apple-tv",
    ...hrefs,
  ]) {
    await page.goto(href);
    const cut = await page
      .locator(`${HERO} .grid-hero-stage p`)
      .evaluateAll((paragraphs) =>
        paragraphs
          .filter(
            (p) =>
              getComputedStyle(p).webkitLineClamp !== "none" ||
              p.scrollHeight > p.clientHeight + 1
          )
          .map((p) => p.textContent)
      );
    expect(cut, href).toEqual([]);
  }
});

test("a profile's links share their row evenly", async ({ page }) => {
  for (const route of ["/jess", "/rafa"]) {
    await page.goto(route);
    const hero = page.locator(HERO);
    const name = await hero
      .locator("section", { has: page.locator("h2") })
      .boundingBox();
    const tiles = await hero
      .locator('a[aria-label*=" on "]')
      .evaluateAll((links) =>
        links.map((link) => {
          const box = (
            link.closest("section") as Element
          ).getBoundingClientRect();
          return { left: box.left, right: box.right, width: box.width };
        })
      );
    expect(tiles.length, route).toBeGreaterThan(0);
    const widths = tiles.map((tile) => tile.width);
    expect(Math.max(...widths) - Math.min(...widths), route).toBeLessThan(1);
    expect(Math.abs(tiles[0].left - (name?.x ?? 0)), route).toBeLessThan(1);
    expect(
      Math.abs(
        (tiles.at(-1)?.right ?? 0) - ((name?.x ?? 0) + (name?.width ?? 0))
      ),
      route
    ).toBeLessThan(1);
    // The portrait is framed like every hero's media: a flush panel.
    const portrait = hero.locator(".grid-hero-media");
    expect(
      await portrait.evaluate((panel) => getComputedStyle(panel).paddingTop)
    ).toBe("0px");
    await expect(portrait.locator(".media-frame img")).toBeVisible();
  }
});

test("a portfolio hero mounts its screenshot whole; a series hero fills its frame", async ({
  page,
}) => {
  // Portfolio work: the whole picture, contained in the panel at its own
  // ratio. A writing series: cover art edge to edge.
  const expected = {
    "/projects/concerned-eu": { objectFit: "contain", whole: true },
    "/projects/x-files": { fills: true, objectFit: "cover" },
  } as const;
  for (const viewport of [DESKTOP, PHONE]) {
    await page.setViewportSize(viewport);
    for (const [route, want] of Object.entries(expected)) {
      await page.goto(route);
      const image = page.locator(`${HERO} .grid-hero-media .media-frame img`);
      await expect(image).toBeVisible();
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.complete))
        .toBe(true);
      const fit = await image.evaluate((img: HTMLImageElement) => {
        const box = img.getBoundingClientRect();
        const frame = (
          img.closest(".grid-hero-media") as Element
        ).getBoundingClientRect();
        const sides = ["left", "right", "top", "bottom"] as const;
        const inside =
          box.left >= frame.left - 0.5 &&
          box.right <= frame.right + 0.5 &&
          box.top >= frame.top - 0.5 &&
          box.bottom <= frame.bottom + 0.5;
        const ratio =
          box.width / box.height / (img.naturalWidth / img.naturalHeight);
        return {
          fills: sides.every((side) => Math.abs(box[side] - frame[side]) < 1.5),
          objectFit: getComputedStyle(img).objectFit,
          whole: inside && Math.abs(ratio - 1) < 0.02,
        };
      });
      expect(fit, `${route} at ${viewport.width}`).toMatchObject(want);
    }
  }
});

test("the activities archive leads with its title", async ({ page }) => {
  await page.goto("/activities");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toBeVisible();
  // Visible to sighted readers too, not a screen-reader-only heading.
  const heading = await page.locator("h1").boundingBox();
  expect(heading?.height ?? 0).toBeGreaterThanOrEqual(24);
  await page.setViewportSize(PHONE);
  await page.goto("/activities");
  const title = await page.locator("main h1").boundingBox();
  expect((title?.y ?? 0) + (title?.height ?? 0)).toBeLessThanOrEqual(
    PHONE.height
  );
  // The first entry's own title is on the first screen.
  const first = await page.locator("main article h2").first().boundingBox();
  expect((first?.y ?? 0) + (first?.height ?? 0)).toBeLessThanOrEqual(
    PHONE.height
  );
});

test("every ledger label is legible", async ({ page }) => {
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await page.addInitScript((value) => {
      localStorage.setItem("theme", value);
    }, theme);
    await page.goto("/activities");
    const ledger = page.locator('nav[aria-label="Filter activities by type"]');
    await expect(ledger).toBeVisible();
    const failures = await ledger.evaluate((nav, minimum) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      const rgb = (color: string): number[] => {
        context?.clearRect(0, 0, 1, 1);
        if (context) {
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
        }
        return [...(context?.getImageData(0, 0, 1, 1).data ?? [])].slice(0, 3);
      };
      const luminance = (color: string) => {
        const [r, g, b] = rgb(color).map((value) => {
          const c = value / 255;
          return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const opacity = (element: Element | null): number => {
        let value = 1;
        for (
          let node = element;
          node && node !== nav;
          node = node.parentElement
        ) {
          value *= Number(getComputedStyle(node).opacity);
        }
        return value;
      };
      const problems: string[] = [];
      for (const panel of nav.querySelectorAll("section")) {
        const background = getComputedStyle(panel).backgroundColor;
        for (const text of panel.querySelectorAll(
          ".activity-seal-label, .tone-muted"
        )) {
          const a = luminance(getComputedStyle(text).color);
          const b = luminance(background);
          const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          if (ratio < minimum || opacity(text) < 1) {
            problems.push(
              `${text.textContent}: ${ratio.toFixed(2)}:1 at opacity ${opacity(text)}`
            );
          }
        }
      }
      return problems;
    }, MIN_TEXT_CONTRAST);
    expect(failures, theme).toEqual([]);
  }
});

test("a lone topic joins the byline's rail panel", async ({ page }) => {
  await page.goto("/posts");
  const stranded = await page
    .locator("main article .surface-rail-panel")
    .evaluateAll(
      (panels) =>
        panels.filter(
          (panel) =>
            panel.querySelectorAll(".topic-pill").length === 1 &&
            panel.querySelectorAll(".ui-meta-link").length === 0
        ).length
    );
  expect(stranded).toBe(0);
});
