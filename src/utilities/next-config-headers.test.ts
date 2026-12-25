import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

const HINT_HEADERS = ["Accept-CH", "Critical-CH"];

describe("colour scheme client hints", () => {
  it("asks for the hint in the admin panel only, so public visits aren't restarted", async () => {
    const rules = await nextConfig.headers();
    const sources = rules
      .filter(({ headers }) =>
        headers.some(({ key }) => HINT_HEADERS.includes(key))
      )
      .map(({ source }) => source);

    expect(sources).toEqual(["/admin/:path*"]);
  });
});
