import { readdirSync } from "node:fs";
import path from "node:path";
import { expect, it as test } from "vitest";

const FRONTEND = path.resolve(import.meta.dirname, "../app/(frontend)");

// It would wrap every route nested below it, and a direct visit would paint
// its shape before the page's own (PublicPageBoundary).
test("leaves loading states to the pages, with no loading.tsx to inherit", () => {
  const files = readdirSync(FRONTEND, { encoding: "utf8", recursive: true });
  expect(files.filter((file) => file.endsWith("loading.tsx"))).toEqual([]);
});
