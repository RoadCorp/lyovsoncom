import { existsSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Logo } from "./logo";

const MASK = /--crest-mask:url\(&quot;(?<src>.+?)&quot;\)/u;
const PUBLIC = path.resolve(import.meta.dirname, "../../../public");

describe("the masthead crest", () => {
  const src = renderToStaticMarkup(<Logo />).match(MASK)?.groups?.src ?? "";

  it("masks with a static file, never the image optimizer", () => {
    // A rate-limited optimizer (429) leaves a mask that paints nothing.
    expect(src).not.toContain("/_next/image");
    expect(src.startsWith("/")).toBe(true);
    expect(existsSync(path.join(PUBLIC, src))).toBe(true);
  });
});
