import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

// Structure and navigation, measured: the crest never depends on the image
// optimizer, a failed picture is a composed plate, every archive is named
// before its first entry, three-unit pages sit centred on a wide grid,
// ornaments never touch a neighbour, and the nav and cards keep every
// destination within keyboard reach.

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1300, height: 900 };
const WIDE = { width: 1700, height: 1000 };
const TOPIC = "/topics/programming";
const LONG_POST = "/posts/in-what-we-trust";
const SEARCH = "/search?q=vercel";

// Reduced motion: the first-load entrance would move cards mid-measure.
test.use({ reducedMotion: "reduce" });

test("the masthead holds still from page to page", async ({ page }) => {
  for (const width of [768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const places = new Set<string>();
    for (const route of ["/", "/about", "/posts", "/activities", "/jess"]) {
      await page.goto(route);
      // One reading: the streamed masthead replaces its fallback as it lands.
      places.add(
        await page.evaluate(() =>
          [".nav-plate-crest", ".nav-plate-links"]
            .map((part) => document.querySelector(`.nav-plate ${part}`))
            .map((element) => element?.getBoundingClientRect())
            .map((box) => `${box?.top.toFixed()}+${box?.height.toFixed()}`)
            .join(" ")
        )
      );
    }
    expect([...places], `${width}px`).toHaveLength(1);
  }
});

test("the masthead crest is a static mask, not an optimizer URL", async ({
  page,
}) => {
  await page.goto("/posts");
  const mask = await page
    .locator(".crest-mark")
    .first()
    .evaluate((element) => getComputedStyle(element).maskImage);
  expect(mask).toContain("/crest-mask.webp");
  expect(mask).not.toContain("/_next/image");
});

test("a picture that fails to load becomes a plate, not a broken icon", async ({
  page,
}) => {
  await page.route("**/_next/image**", (route) =>
    route.fulfill({ status: 429, body: "" })
  );
  await page.setViewportSize(DESKTOP);
  await page.goto("/posts");
  const frame = page.locator(".media-frame[data-failed]").first();
  await expect(frame).toBeVisible();
  const look = await frame.evaluate((element) => ({
    picture: getComputedStyle(
      element.querySelector(".media-picture") as Element
    ).visibility,
    crest: getComputedStyle(element, "::before").maskImage,
  }));
  expect(look.picture).toBe("hidden");
  expect(look.crest).toContain("/crest-mask.webp");
});

for (const viewport of [PHONE, DESKTOP]) {
  test(`a bio's title shares the first screen with its text at ${viewport.width}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/rafa/bio");
    const title = await page.locator("main h1").boundingBox();
    const text = await page
      .locator(".grid-slot-profile-body .content-prose p")
      .first()
      .boundingBox();
    expect(title?.y ?? Number.POSITIVE_INFINITY).toBeLessThan(viewport.height);
    expect(text?.y ?? Number.POSITIVE_INFINITY).toBeLessThan(viewport.height);
  });
}

const ARCHIVES = [
  "/posts",
  "/activities",
  "/projects",
  TOPIC,
  "/posts/type/article",
  "/activities/type/watch",
  "/activities/page/2",
];

for (const viewport of [PHONE, DESKTOP, WIDE]) {
  test(`every archive is named before its first entry at ${viewport.width}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const misplaced: string[] = [];
    for (const route of ARCHIVES) {
      await page.goto(route);
      const heading = page.locator("main h1");
      await expect(heading, route).toBeVisible();
      const titleBox = await heading.boundingBox();
      const entryBox = await page
        .locator("main article h2")
        .first()
        .boundingBox();
      if (!(titleBox && entryBox) || titleBox.y + 1 > entryBox.y) {
        misplaced.push(
          `${route}: h1 at ${titleBox?.y}, first entry at ${entryBox?.y}`
        );
      }
    }
    expect(misplaced).toEqual([]);
  });
}

test("a topic leads back to the index", async ({ page }) => {
  await page.goto(TOPIC);
  await expect(
    page.locator("main").getByRole("link", { name: "All topics" })
  ).toHaveAttribute("href", "/topics");
});

function sideMargins(page: Page) {
  return page.evaluate(() => {
    const cards = [
      ...document.querySelectorAll(
        ".site-content > .grid-card, main .grid-card"
      ),
    ].map((card) => card.getBoundingClientRect());
    const left = Math.min(...cards.map((rect) => rect.left));
    const right = Math.max(...cards.map((rect) => rect.right));
    return { left, right: document.documentElement.clientWidth - right };
  });
}

test("three-unit pages sit centred on a four-column grid", async ({ page }) => {
  await page.setViewportSize(WIDE);
  const offCentre: string[] = [];
  for (const route of [
    LONG_POST,
    "/ai-docs",
    "/rafa/bio",
    "/about",
    "/topics",
    "/no-such-page",
  ]) {
    await page.goto(route);
    const { left, right } = await sideMargins(page);
    if (Math.abs(left - right) > 2) {
      offCentre.push(`${route}: ${left}px left, ${right}px right`);
    }
  }
  expect(offCentre).toEqual([]);
});

test("a long post's contents stay in view as the essay scrolls", async ({
  page,
}) => {
  await page.setViewportSize(DESKTOP);
  await page.goto(LONG_POST);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  const box = await page.locator(".post-rail-contents").boundingBox();
  expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
  expect(box?.y ?? Number.POSITIVE_INFINITY).toBeLessThan(DESKTOP.height);
});

test("phone search has one Close, a query bar over the results, and Escape keeps them", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.goto(SEARCH);
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(
    nav.getByText("Close", { exact: true }).filter({ visible: true })
  ).toHaveCount(1);
  const field = page.locator("#nav-search");
  await expect(field).toBeVisible();
  const entry = await page.locator("main article h2").first().boundingBox();
  expect(entry?.y ?? Number.POSITIVE_INFINITY).toBeLessThan(PHONE.height);

  await field.focus();
  await page.keyboard.press("Escape");
  await expect(field).toHaveCount(0);
  await expect(page).toHaveURL(SEARCH);
  await expect(page.locator("main article h2").first()).toBeVisible();
});

test("desktop search keeps the masthead's way home", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto(SEARCH);
  await expect(page.locator("#nav-search")).toBeVisible();
  await expect(
    page.locator(".site-nav .crest-mark").first().locator("xpath=..")
  ).toHaveAttribute("href", "/");
});

const ORNAMENTED = ["/about", "/ai-docs", LONG_POST, "/contact", "/topics"];

for (const viewport of [PHONE, DESKTOP]) {
  test(`legends, clasps and jewels never touch a neighbour at ${viewport.width}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const collisions: string[] = [];
    for (const route of ORNAMENTED) {
      await page.goto(route);
      collisions.push(
        ...(await page.evaluate((path) => {
          // Each ornament's ink box (a legend with its paper ring, which
          // knocks out what it overlaps) and each card it must stay clear of.
          const marks = [
            ...document.querySelectorAll(
              ".surface-card-legend, .crest-clasp, .crest-jewel"
            ),
          ].flatMap((mark) => {
            const box = mark.getBoundingClientRect();
            if (box.width === 0) {
              return [];
            }
            const ring = mark.classList.contains("surface-card-legend")
              ? 3.5
              : 0;
            return [
              {
                name: mark.getAttribute("class") ?? "",
                own: mark.closest(".grid-card"),
                left: box.left,
                right: box.right,
                top: box.top - ring + scrollY,
                bottom: box.bottom + ring + scrollY,
              },
            ];
          });
          const cards = [
            ...document.querySelectorAll(
              ".site-content > .grid-card, main .grid-card"
            ),
          ].map((card) => {
            const box = card.getBoundingClientRect();
            return {
              name: card.className,
              own: card,
              left: box.left,
              right: box.right,
              top: box.top + scrollY,
              bottom: box.bottom + scrollY,
            };
          });
          const related = (a: Element | null, b: Element | null) =>
            !(a && b) || a === b || a.contains(b) || b.contains(a);
          const found: string[] = [];
          for (const [index, mark] of marks.entries()) {
            if (mark.top < 0) {
              found.push(`${path}: ${mark.name} clips the top`);
            }
            for (const other of [...cards, ...marks.slice(index + 1)]) {
              if (related(mark.own, other.own)) {
                continue;
              }
              if (
                mark.left < other.right &&
                other.left < mark.right &&
                mark.top < other.bottom &&
                other.top < mark.bottom
              ) {
                found.push(`${path}: ${mark.name} touches ${other.name}`);
              }
            }
          }
          return found;
        }, route))
      );
    }
    expect(collisions).toEqual([]);
  });
}

test("a crest frame holds its content centred, top and bottom alike", async ({
  page,
}) => {
  await page.goto("/rafa");
  const padding = await page
    .locator(".grid-card--crest")
    .first()
    .evaluate((card) => {
      const style = getComputedStyle(card);
      return [style.paddingTop, style.paddingBottom];
    });
  expect(padding[0]).toBe(padding[1]);
});

test("the topic index runs alphabetically under heads that agree", async ({
  page,
}) => {
  await page.goto("/topics");
  const cards = await page
    .locator(".surface-card:has(.topic-index)")
    .evaluateAll((sections) =>
      sections.map((section) => ({
        head: section.querySelector(".surface-card-legend span")?.textContent,
        names: [...section.querySelectorAll(".topic-index-name")].map(
          (name) => name.textContent ?? ""
        ),
      }))
    );
  const names = cards.flatMap((card) => card.names);
  expect(names).toEqual(
    [...names].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }))
  );
  for (const card of cards) {
    const first = card.names.at(0);
    const last = card.names.at(-1);
    expect(card.head).toBe(first === last ? first : `${first} – ${last}`);
  }
});

test("a card's byline people and topics are keyboard stops", async ({
  page,
}) => {
  await page.goto("/posts");
  const bylines = page.locator("main .card-byline-link");
  await expect(bylines.first()).toBeVisible();
  const unreachable = await bylines.evaluateAll(
    (links) => links.filter((link) => (link as HTMLElement).tabIndex < 0).length
  );
  expect(unreachable).toBe(0);
});

test("every nav tile rings its focus inside its edge", async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto("/posts");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const offsets = await Promise.all(
    [
      nav.getByRole("link", { name: "Rafa", exact: true }),
      nav.getByRole("button", { name: "Menu", exact: true }),
    ].map((tile) =>
      tile.evaluate((element) =>
        getComputedStyle(element).getPropertyValue("--ring-offset").trim()
      )
    )
  );
  expect(offsets[0]).not.toBe("");
  expect(offsets[1]).toBe(offsets[0]);
});
