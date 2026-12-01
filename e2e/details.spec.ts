import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

// The detail slips, measured: reference rows say what a reference is, tool
// marks read at 7:1, a ledger adds up to its archive, legends name roles,
// link lines and taglines never strand a mark, the initial and the phone's
// hyphenation are tuned, clamps end on whole words, and logos don't glare.

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1300, height: 900 };
const POST = "/posts/the-vercel-stack";
const PROJECT = "/projects/lyovson-com";
const LICENCE_CREDIT = /Wikimedia Commons|Public domain|CC BY/u;
const TILE_COUNT = /\((?<count>\d+)\)/u;
const EMAIL = /@/u;
const NOINDEX = /noindex/u;

// Reduced motion: the first-load entrance would move cards mid-measure.
test.use({ reducedMotion: "reduce", viewport: DESKTOP });

/** Installs `window.luminance`: a colour's sRGB relative luminance. */
async function withLuminance(page: Page) {
  await page.addInitScript(() => {
    const context = document.createElement("canvas").getContext("2d");
    const linear = (value: number) => {
      const channel = value / 255;
      return channel <= 0.040_45
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4;
    };
    Object.assign(window, {
      luminance(colour: string) {
        if (!context) {
          return 1;
        }
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = colour;
        context.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
        return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
      },
    });
  });
}

type WithLuminance = Window & { luminance: (colour: string) => number };

async function setTheme(page: Page, theme: "light" | "dark") {
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript((value) => {
    localStorage.setItem("theme", value);
  }, theme);
}

test("reference rows say what a reference is, not whose photo it is", async ({
  page,
}) => {
  await page.goto(POST);
  const rows = page.locator("aside .surface-card:has(.surface-card-legend)");
  await expect(rows.first()).toBeVisible();
  const text = (await rows.allTextContents()).join(" ");
  expect(text).not.toMatch(LICENCE_CREDIT);
});

for (const theme of ["light", "dark"] as const) {
  test(`a tool's mark reads at 7:1 on its tag by ${theme}`, async ({
    page,
  }) => {
    await setTheme(page, theme);
    await withLuminance(page);
    await page.goto(PROJECT);
    const ratios = await page
      .locator(".rubric-tag .rubric-jewel[data-tinted]")
      .evaluateAll((jewels) => {
        const { luminance } = window as unknown as WithLuminance;
        const groundOf = (element: Element | null): string => {
          for (let node = element; node; node = node.parentElement) {
            const colour = getComputedStyle(node).backgroundColor;
            if (!colour.endsWith(", 0)") && colour !== "transparent") {
              return colour;
            }
          }
          return "white";
        };
        return jewels.map((jewel) => {
          const mark = luminance(getComputedStyle(jewel).color);
          const ground = luminance(groundOf(jewel));
          return (
            (Math.max(mark, ground) + 0.05) / (Math.min(mark, ground) + 0.05)
          );
        });
      });
    expect(ratios.length).toBeGreaterThan(0);
    for (const ratio of ratios) {
      expect(ratio).toBeGreaterThanOrEqual(7);
    }
  });
}

// Where each page states its count: the archive's plate, and /now's
// figure over its "Logged Entries" label.
const COUNTS = [
  ["/activities", "main >> text=/^\\d+ entries$/"],
  [
    "/now",
    "xpath=//main//p[following-sibling::p[1][normalize-space()='Logged Entries']]",
  ],
] as const;

for (const [route, countText] of COUNTS) {
  test(`${route}'s ledger adds up to its count`, async ({ page }) => {
    await page.goto(route);
    const ledger = page.getByRole("navigation", {
      name: "Filter activities by type",
    });
    const labels = await ledger
      .getByRole("link")
      .evaluateAll((links) =>
        links.map((link) => link.getAttribute("aria-label") ?? "")
      );
    const sum = labels.reduce(
      (total, label) =>
        total + Number(label.match(TILE_COUNT)?.groups?.count ?? 0),
      0
    );
    const count = await page.locator(countText).first().textContent();
    expect(sum).toBe(Number.parseInt(count ?? "", 10));
  });
}

for (const route of ["/about", "/contact"]) {
  test(`${route}'s person cards name a role in the legend, the person in the heading`, async ({
    page,
  }) => {
    await page.goto(route);
    const repeated = await page
      .locator(".surface-card-legend")
      .evaluateAll((legends) =>
        legends.flatMap((legend) => {
          const label = legend.textContent?.trim().toLowerCase() ?? "";
          const card = legend.parentElement;
          const named = [...(card?.querySelectorAll("a, h2, h3") ?? [])].some(
            (heading) => heading.textContent?.trim().toLowerCase() === label
          );
          return named ? [label] : [];
        })
      );
    expect(repeated).toEqual([]);
  });
}

test("the contact hero's actions share one shape", async ({ page }) => {
  await page.goto("/contact");
  const hero = page.locator(".grid-slot-hero");
  const radii = await Promise.all(
    [
      hero.getByRole("link", { name: EMAIL }),
      hero.getByRole("button", { name: "Copy address" }),
    ].map((control) =>
      control.evaluate((element) => getComputedStyle(element).borderRadius)
    )
  );
  expect(radii[0]).toBe(radii[1]);
  await expect(page.getByText("Direct card")).toHaveCount(0);
});

test("a wrapped link line never starts on a lone lozenge", async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/no-such-page");
  const stranded = await page.locator(".link-line").evaluateAll((lines) =>
    lines.flatMap((line) => {
      const marks = [...line.querySelectorAll("svg")].filter(
        (mark) => mark.getBoundingClientRect().width > 0
      );
      const links = [...line.querySelectorAll("a")].map((link) =>
        link.getBoundingClientRect()
      );
      return marks.filter((mark) => {
        const box = mark.getBoundingClientRect();
        return !links.some(
          (link) =>
            link.right <= box.left + 1 &&
            Math.abs(link.top + link.height / 2 - (box.top + box.height / 2)) <
              link.height
        );
      }).length;
    })
  );
  expect(stranded.every((count) => count === 0)).toBe(true);
});

test("the woodcut initial sits close to its text", async ({ page }) => {
  await page.goto(POST);
  const { gap, line } = await page
    .locator(".content-prose--article > p")
    .first()
    .evaluate((paragraph) => ({
      gap: Number.parseFloat(
        getComputedStyle(paragraph, "::first-letter").marginInlineEnd
      ),
      line: Number.parseFloat(getComputedStyle(paragraph).lineHeight),
    }));
  expect(gap).toBeLessThanOrEqual(line * 0.31);
});

test("a phone's prose hyphenates only long words, never twice running", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await page.goto(POST);
  const limits = await page
    .locator(".content-prose p")
    .first()
    .evaluate((paragraph) => {
      const style = getComputedStyle(paragraph);
      return {
        hyphens: style.hyphens,
        chars: style.getPropertyValue("hyphenate-limit-chars"),
      };
    });
  expect(limits.hyphens).toBe("auto");
  expect(limits.chars).toBe("8 3 3");
});

test("a lead's clamped standfirst ends on a whole word", async ({ page }) => {
  await page.goto("/search?q=vercel");
  const dek = page.locator(".lead-dek").first();
  await expect(dek).toBeVisible();
  await expect(dek.locator(".clamp-word").first()).toBeAttached();
});

test("a profile's tagline never leaves its last word alone", async ({
  page,
}) => {
  await page.goto("/rafa");
  const lastLine = await page
    .locator(".grid-slot-hero p.text-center")
    .first()
    .evaluate((paragraph) => {
      const range = document.createRange();
      range.selectNodeContents(paragraph);
      const rects = [...range.getClientRects()];
      const bottom = Math.max(...rects.map((rect) => rect.top));
      return rects
        .filter((rect) => Math.abs(rect.top - bottom) < 2)
        .reduce((width, rect) => width + rect.width, 0);
    });
  expect(lastLine).toBeGreaterThan(60);
});

test("by night a logo's mat sits below the text, not glaring", async ({
  page,
}) => {
  await setTheme(page, "dark");
  await withLuminance(page);
  await page.goto(POST);
  const mat = await page
    .locator('[data-ground="logo"] .media-image')
    .first()
    .evaluate((image) =>
      (window as unknown as WithLuminance).luminance(
        getComputedStyle(image).backgroundColor
      )
    );
  expect(mat).toBeLessThan(0.6);
});

test("the topic index's plate is framed once, as every archive's", async ({
  page,
}) => {
  await page.goto("/topics");
  await expect(page.locator(".surface-card:has(h1) .crest-frame")).toHaveCount(
    0
  );
});

test("an activity type with nothing logged stays out of the index", async ({
  page,
}) => {
  // The ledger shows a tile for every type with a public entry.
  await page.goto("/activities");
  const logged = new Set(
    await page
      .getByRole("navigation", { name: "Filter activities by type" })
      .getByRole("link")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")))
  );
  const paths = ["read", "watch", "listen", "play", "visit", "learn"].map(
    (type) => `/activities/type/${type}`
  );
  const sitemap = await (await page.request.get("/sitemap.xml")).text();
  expect(paths.filter((path) => sitemap.includes(`${path}</loc>`))).toEqual(
    paths.filter((path) => logged.has(path))
  );
  for (const path of paths.filter((entry) => !logged.has(entry))) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute(
      "content",
      NOINDEX
    );
  }
});
