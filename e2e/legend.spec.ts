import { expect, test } from "@playwright/test";

// A card legend's label is tight uppercase mono, and an accent like the Ó in
// LYÓVSON rises above the capitals. Measure each label's real ink (canvas
// metrics of the computed font) against every box that clips it vertically.
test("card legends never clip accents above the capitals", async ({ page }) => {
  await page.goto("/contact");
  const legends = page.locator(".surface-card-legend");
  await expect(legends.first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  const clipped = await legends.evaluateAll((elements) =>
    elements.flatMap((legend) => {
      const label = legend.querySelector("span");
      if (!label?.textContent) {
        return [];
      }
      const style = getComputedStyle(label);
      const marker = document.createElement("i");
      marker.style.cssText =
        "display:inline-block;width:0;height:0;vertical-align:baseline";
      label.prepend(marker);
      const baseline = marker.getBoundingClientRect().bottom;
      marker.remove();

      const context = document.createElement("canvas").getContext("2d");
      if (!context) {
        return [];
      }
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const text =
        style.textTransform === "uppercase"
          ? label.textContent.toUpperCase()
          : label.textContent;
      const inkTop =
        baseline - context.measureText(text).actualBoundingBoxAscent;

      const problems: string[] = [];
      for (
        let element: Element | null = label;
        element && element !== legend.parentElement;
        element = element.parentElement
      ) {
        const computed = getComputedStyle(element);
        if (computed.overflowY === "visible") {
          continue;
        }
        const clipTop =
          element.getBoundingClientRect().top +
          Number.parseFloat(computed.borderTopWidth);
        if (inkTop < clipTop) {
          problems.push(
            `${text}: ink ${(clipTop - inkTop).toFixed(2)}px above .${element.classList[0]}`
          );
        }
      }
      return problems;
    })
  );

  expect(clipped).toEqual([]);
});
