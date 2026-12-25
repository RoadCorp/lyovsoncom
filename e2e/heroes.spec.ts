import type { Locator, Page } from "@playwright/test";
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
const TED_LASSO = /^Ted Lasso$/u;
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
      // The byline's links overflow it with their tap targets, not text.
      .locator(`${HERO} .grid-hero-stage p:not(:has(.content-link))`)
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
    await expect(portrait.locator(".media-frame .media-image")).toBeVisible();
  }
});

/** Where a picture sits in a frame: filling it, and/or whole (uncropped). */
async function fitIn(page: Page, image: string | Locator, frame: string) {
  const img = (typeof image === "string" ? page.locator(image) : image).first();
  await img.scrollIntoViewIfNeeded();
  await expect(img).toBeVisible();
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.complete))
    .toBe(true);
  return img.evaluate((el: HTMLImageElement, frameSelector) => {
    const box = el.getBoundingClientRect();
    const bounds = (
      el.closest(frameSelector) as Element
    ).getBoundingClientRect();
    const sides = ["left", "right", "top", "bottom"] as const;
    const inside =
      box.left >= bounds.left - 0.5 &&
      box.right <= bounds.right + 0.5 &&
      box.top >= bounds.top - 0.5 &&
      box.bottom <= bounds.bottom + 0.5;
    const ratio = box.width / box.height / (el.naturalWidth / el.naturalHeight);
    const fit = getComputedStyle(el).objectFit;
    return {
      fills: sides.every((side) => Math.abs(box[side] - bounds[side]) < 1.5),
      // Whole: inside the frame at its own ratio, or covering a frame of
      // exactly its own shape.
      whole:
        inside &&
        (fit === "contain" || fit === "cover") &&
        Math.abs(ratio - 1) < 0.02,
    };
  }, frame);
}

test("one fit rule: a picture fills a frame of its shape, else sits whole on its mat", async ({
  page,
}) => {
  // A 1.9 screenshot: a phone hero takes its shape; the square g2+ panel
  // shows it whole on its mat. A square cover fills the square panel.
  const expected = {
    "/projects/concerned-eu": { whole: true },
    "/projects/x-files": { fills: true },
  } as const;
  for (const viewport of [DESKTOP, PHONE]) {
    await page.setViewportSize(viewport);
    for (const [route, want] of Object.entries(expected)) {
      await page.goto(route);
      const fit = await fitIn(
        page,
        `${HERO} .grid-hero-media .media-image`,
        ".grid-hero-media"
      );
      expect(fit, `${route} at ${viewport.width}`).toMatchObject(want);
    }
  }
});

test("the hero and the archive card show the same cover whole", async ({
  page,
}) => {
  for (const viewport of [DESKTOP, PHONE]) {
    await page.setViewportSize(viewport);
    await page.goto("/references/ted-lasso");
    const hero = await fitIn(
      page,
      `${HERO} .grid-hero-media .media-image`,
      ".grid-hero-media"
    );
    expect(hero, `hero at ${viewport.width}`).toMatchObject({ whole: true });
    // The same cover on its archive card.
    await page.goto("/activities");
    const entry = page
      .locator("main article")
      .filter({ has: page.locator("h2", { hasText: TED_LASSO }) });
    const card = await fitIn(
      page,
      entry.locator(".card-caption-media .media-image"),
      ".card-caption-media"
    );
    expect(card, `card at ${viewport.width}`).toMatchObject({ whole: true });
    // The mat behind it is decorative.
    await expect(
      entry.locator(".card-caption-media .media-mat")
    ).toHaveAttribute("aria-hidden", "true");
  }
});

test("the activities archive leads with its title", async ({ page }) => {
  await page.goto("/activities");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toBeVisible();
  // Visible to sighted readers too, not a screen-reader-only heading.
  const size = await page
    .locator("h1")
    .evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));
  expect(size).toBeGreaterThanOrEqual(24);
  const heading = await page.locator("h1").boundingBox();
  expect(heading?.width ?? 0).toBeGreaterThan(100);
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

test("forced colours drop the mat's blur", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/references/ted-lasso");
  const mat = page.locator(`${HERO} .grid-hero-media .media-mat`);
  await expect(mat).toHaveCount(1);
  await expect(mat).toBeHidden();
  await expect(
    page.locator(`${HERO} .grid-hero-media .media-image`)
  ).toBeVisible();
});

test("a mat shows exactly where its frame's fit is the mat, at every width", async ({
  page,
}) => {
  for (const viewport of [PHONE, { width: 1300, height: 900 }]) {
    await page.setViewportSize(viewport);
    for (const route of ["/", "/projects", "/activities", "/posts"]) {
      await page.goto(route);
      const wrong = await page.evaluate((width) => {
        return [...document.querySelectorAll(".media-frame[data-fit]")].flatMap(
          (frame) => {
            const fit =
              width >= 744
                ? (frame.getAttribute("data-fit-g2") ??
                  frame.getAttribute("data-fit"))
                : frame.getAttribute("data-fit");
            const mat = frame.querySelector(".media-mat");
            const shown = mat
              ? getComputedStyle(mat).display !== "none"
              : false;
            const wanted =
              fit === "mat" && frame.getAttribute("data-ground") !== "logo";
            return shown === wanted ? [] : [`${fit} ${shown}`];
          }
        );
      }, viewport.width);
      expect(wrong, `${route} at ${viewport.width}`).toEqual([]);
    }
  }
});

test("by night a logo and its white ground take the night tone together", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.goto("/posts/first-things-first-x-articles");
  const logo = page.locator('.media-frame[data-ground="logo"] .media-image');
  await expect(logo.first()).toBeAttached();
  const look = await logo.first().evaluate((img) => {
    const style = getComputedStyle(img);
    return { filter: style.filter, ground: style.backgroundColor };
  });
  // The white ground is the picture's own, so the tone dims both.
  expect(look.filter).toContain("brightness");
  expect(look.ground).not.toBe("rgba(0, 0, 0, 0)");
});
