import { instant } from "@next/playwright";
import { expect, test } from "@playwright/test";

// The theme button announces its state, e.g. "Theme: Light. Switch to Dark".
const THEME_BUTTON_NAME = /^Theme: /u;
// The current tile's mark-stroke frame, in a computed box-shadow.
const MARK_STROKE_FRAME = / 0px 0px 0px 2px inset/u;

test("initial shell exposes usable navigation before dynamic content", async ({
  page,
  baseURL,
}) => {
  await instant(
    page,
    async () => {
      await page.goto("/");
      await expect(
        page.getByRole("navigation", { name: "Main navigation" })
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Rafa", exact: true }).first()
      ).toBeVisible();
    },
    { baseURL }
  );
  await expect(page.locator('a[href^="/posts/"]').first()).toBeVisible();
});

test("menu navigation keeps its frame while destination work is withheld", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const posts = page.getByRole("link", { name: "Posts", exact: true });
  await expect(posts).toBeVisible();
  await instant(page, async () => {
    await posts.click();
    await page.waitForURL("**/posts");
    await expect(
      page.getByRole("navigation", { name: "Main navigation" })
    ).toBeVisible();
  });
  await expect(page.locator('a[href^="/posts/"]').first()).toBeVisible();
});

test("article and Back retain correct content and navigation", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/posts");
  const article = page
    .locator('a[href^="/posts/"]')
    .filter({ has: page.locator("h2") })
    .first();
  const title = (await article.locator("h2").textContent())?.trim() ?? "";
  const href = await article.getAttribute("href");
  await article.hover();
  await article.click();
  await expect(page).toHaveURL((url) => url.pathname === href);
  await expect(page.locator("h1").first()).toHaveText(title);
  await page.goBack();
  await expect(page).toHaveURL((url) => url.pathname === "/posts");
  await expect(article).toBeVisible();
  expect(errors).toEqual([]);
});

test("typing does not execute search and Escape restores navigation", async ({
  page,
}) => {
  const searchRequests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (
      url.pathname === "/api/search" ||
      (url.pathname.endsWith("/search") && url.searchParams.has("q"))
    ) {
      searchRequests.push(request.url());
    }
  });
  await page.goto("/search");
  const input = page.getByRole("searchbox", { name: "Search", exact: true });
  await input.fill("a query that is never submitted");
  await expect(input).toHaveValue("a query that is never submitted");
  await expect(
    page.getByRole("button", { name: "Submit search" })
  ).toBeEnabled();
  // Escape closes the field and leaves the page where it was.
  await input.press("Escape");
  await expect(input).toHaveCount(0);
  await expect(page).toHaveURL((url) => url.pathname === "/search");
  expect(searchRequests).toEqual([]);
});

test("public pages remain navigable without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(
    `${test.info().project.use.baseURL || process.env.PLAYWRIGHT_BASE_URL || "http://localhost:7300"}/`
  );
  await expect(
    page.getByRole("navigation", { name: "Main navigation" })
  ).toBeVisible();
  await expect(page.locator('a[href="/rafa"]').first()).toBeVisible();
  await context.close();
});

test("author context survives section changes and a journey beyond route retention", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("link", { name: "Rafa", exact: true }).first().click();
  await expect(page).toHaveURL((url) => url.pathname === "/rafa");
  for (const section of ["Posts", "Activities", "Portfolio"]) {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page
      .getByRole("link", { name: section, exact: true })
      .first()
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/rafa/${section.toLowerCase()}$`, "u")
    );
    await expect(
      page.getByRole("link", { name: "Jess", exact: true }).first()
    ).toBeVisible();
  }
  await page.getByRole("link", { name: "Jess", exact: true }).first().click();
  await expect(page).toHaveURL((url) => url.pathname === "/jess");
  for (const route of [
    "/rafa/portfolio",
    "/rafa/activities",
    "/rafa/posts",
    "/rafa",
    "/",
  ]) {
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${route}$`, "u"));
    await expect(
      page.getByRole("navigation", { name: "Main navigation" })
    ).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("the narrow menu stays usable in both themes and restores keyboard focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await expect(menu).toBeEnabled();
  await menu.press("Enter");
  for (const theme of ["light", "dark"]) {
    if (!(await page.locator("html").getAttribute("class"))?.includes(theme)) {
      await page.getByRole("button", { name: THEME_BUTTON_NAME }).click();
    }
    await expect(page.locator("html")).toHaveClass(new RegExp(theme, "u"));
    await expect(
      page.getByRole("link", { name: "Posts", exact: true })
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth
      )
    ).toBeLessThanOrEqual(1);
    await page.evaluate(async () => {
      window.scrollTo(0, 0);
      await new Promise(requestAnimationFrame);
      await Promise.all(
        document
          .getAnimations()
          .filter(
            (animation) =>
              animation.effect?.getComputedTiming().iterations !==
              Number.POSITIVE_INFINITY
          )
          .map((animation) => animation.finished.catch(() => null))
      );
    });
    await page.screenshot({
      animations: "disabled",
      path: test.info().outputPath(`narrow-menu-${theme}.png`),
    });
  }
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const search = page.getByRole("searchbox", { name: "Search", exact: true });
  await expect(search).toBeFocused();
  await search.press("Escape");
  await expect(
    page.getByRole("button", { name: "Search", exact: true })
  ).toBeFocused();
});

test("the open menu marks the current page, reaches References and closes where it opened", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/projects");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  // The theme is the 44px corner seal, visible in hero mode before opening Menu.
  const heroTheme = nav.getByRole("button", { name: THEME_BUTTON_NAME });
  await expect(heroTheme).toHaveCount(1);
  const heroSeal = await heroTheme.boundingBox();
  expect(heroSeal?.width ?? 0).toBeGreaterThanOrEqual(44);
  expect(heroSeal?.height ?? 0).toBeGreaterThanOrEqual(44);
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.click();
  const projects = nav.getByRole("link", { name: "Projects", exact: true });
  await expect(projects).toHaveAttribute("aria-current", "page");
  await expect(nav.locator("[aria-current]")).toHaveCount(1);
  // The current tile is framed at the mark stroke, as pagination's page.
  const frame = await projects
    .locator("xpath=ancestor::section[1]")
    .evaluate((tile) => getComputedStyle(tile).boxShadow);
  expect(frame).toMatch(MARK_STROKE_FRAME);
  await expect(
    nav.getByRole("link", { name: "References", exact: true })
  ).toHaveAttribute("href", "/references");
  // The theme stays the 44px corner seal in Menu too.
  const theme = nav.getByRole("button", { name: THEME_BUTTON_NAME });
  await expect(theme).toHaveCount(1);
  const seal = await theme.boundingBox();
  expect(seal?.width ?? 0).toBeGreaterThanOrEqual(44);
  expect(seal?.height ?? 0).toBeGreaterThanOrEqual(44);
  const close = nav.getByRole("button", { name: "Close menu", exact: true });
  await close.click();
  await expect(projects).toBeHidden();
  await expect(menu).toBeFocused();
  // M opens it again (focus moves to its first link) and Escape closes it.
  await page.keyboard.press("m");
  await expect(close).toBeVisible();
  await expect(
    nav.getByRole("link", { name: "Posts", exact: true })
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(close).toBeHidden();
});

test("Close takes the tile its opener held, in every menu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  // A control's tile, relative to the nav card (search's input may scroll
  // the page).
  const boxOf = async (name: string) => {
    const control = nav.getByRole("button", { name, exact: true });
    // Enabled: the hydrated nav, not the streamed shell it replaces.
    await expect(control).toBeEnabled();
    const [box, card] = await Promise.all([
      control.boundingBox(),
      nav.boundingBox(),
    ]);
    return {
      height: Math.round(box?.height ?? 0),
      width: Math.round(box?.width ?? 0),
      x: Math.round((box?.x ?? 0) - (card?.x ?? 0)),
      y: Math.round((box?.y ?? 0) - (card?.y ?? 0)),
    };
  };
  // The global menu, a person's menu (/rafa has different tiles) and
  // search, opened from the menu's Search tile.
  for (const route of ["/projects", "/rafa/bio"]) {
    await page.goto(route);
    const opener = await boxOf("Menu");
    await nav.getByRole("button", { name: "Menu", exact: true }).click();
    // Polled: the controls trade places in a view transition.
    await expect.poll(() => boxOf("Close menu"), route).toEqual(opener);
    const search = await boxOf("Search");
    await nav.getByRole("button", { name: "Search", exact: true }).click();
    await expect.poll(() => boxOf("Close"), route).toEqual(search);
  }
});

test("the colophon's actions share the label's capitals", async ({ page }) => {
  await page.goto("/posts");
  const href = await page
    .locator('main a[href^="/posts/"]')
    .first()
    .getAttribute("href");
  await page.goto(href ?? "/posts");
  const copy = page.getByRole("button", { name: "Copy link", exact: true });
  await expect(copy).toBeVisible();
  expect(
    await copy.evaluate((button) => getComputedStyle(button).textTransform)
  ).toBe("uppercase");
  // Where the system share sheet exists (Safari) one button opens it;
  // elsewhere the share links say where they go and that they open a tab.
  const sheet = await page.evaluate(
    () => typeof navigator.share === "function"
  );
  const shares = sheet
    ? [page.getByRole("button", { name: "Share…", exact: true })]
    : ["Share on X", "LinkedIn"].map((name) =>
        page.getByRole("link", {
          name: `${name} (opens in a new tab)`,
          exact: true,
        })
      );
  for (const share of shares) {
    await expect(share).toBeVisible();
  }
  await expect(
    page.getByRole("link", { name: "Subscribe", exact: true })
  ).toHaveAttribute("href", "/contact#follow-and-feeds");
});

test("preloads Newsreader's roman for first-screen titles and not its italic", async ({
  page,
}) => {
  const response = await page.goto("/");
  // Next sends font preloads as a Link header (and may also write tags).
  const header = response?.headers().link ?? "";
  const preloads = [...header.split(",")]
    .filter((entry) => entry.includes("rel=preload") && entry.includes("font"))
    .map((entry) => entry.slice(entry.indexOf("<") + 1, entry.indexOf(">")));
  const faces = await page.evaluate((linked) => {
    const preloaded = new Set([
      ...linked.map((href) => new URL(href, location.href).href),
      ...[...document.querySelectorAll('link[rel="preload"][as="font"]')].map(
        (link) => (link as HTMLLinkElement).href
      ),
    ]);
    const found: { preloaded: boolean; style: string }[] = [];
    for (const sheet of document.styleSheets) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const rule of rules) {
        if (
          rule instanceof CSSFontFaceRule &&
          rule.style.getPropertyValue("font-family").includes("Newsreader") &&
          !rule.style.getPropertyValue("font-family").includes("Fallback")
        ) {
          const src = rule.style.getPropertyValue("src");
          // The first url(...) of the src descriptor, unquoted, resolved
          // against its stylesheet.
          const url = src
            .slice(src.indexOf("url(") + 4, src.indexOf(")"))
            .replaceAll('"', "");
          found.push({
            preloaded: preloaded.has(
              new URL(url, sheet.href ?? location.href).href
            ),
            style: rule.style.getPropertyValue("font-style"),
          });
        }
      }
    }
    return found;
  }, preloads);
  expect(faces.toSorted((a, b) => a.style.localeCompare(b.style))).toEqual([
    { preloaded: false, style: "italic" },
    { preloaded: true, style: "normal" },
  ]);
});
