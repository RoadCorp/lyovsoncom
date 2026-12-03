import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CMSLink } from "./index";

describe("base-nova UI primitives and CMSLink", () => {
  it("renders Button, Input, and Label on Base UI / native elements with data-slot attributes", () => {
    const buttonHtml = renderToStaticMarkup(
      <Button size="sm" variant="code">
        Copy
      </Button>
    );
    expect(buttonHtml).toContain('data-slot="button"');
    expect(buttonHtml).toContain("Copy");

    const fieldHtml = renderToStaticMarkup(
      <>
        <Label htmlFor="search-box">Search</Label>
        <Input id="search-box" placeholder="Query" type="search" />
      </>
    );
    expect(fieldHtml).toContain('data-slot="label"');
    expect(fieldHtml).toContain('for="search-box"');
    expect(fieldHtml).toContain('data-slot="input"');
    expect(fieldHtml).toContain('type="search"');
  });

  it("renders CMSLink button appearances as native links styled via buttonVariants", () => {
    const internalHtml = renderToStaticMarkup(
      <CMSLink
        appearance="raised"
        label="About"
        size="pill"
        type="custom"
        url="/about"
      />
    );
    expect(internalHtml).toContain('href="/about"');
    expect(internalHtml).toContain("rounded-full");
    expect(internalHtml).not.toContain("<button");

    const externalHtml = renderToStaticMarkup(
      <CMSLink
        appearance="raised"
        label="Example"
        newTab={true}
        size="pill"
        type="custom"
        url="https://example.com"
      />
    );
    expect(externalHtml).toContain('href="https://example.com"');
    expect(externalHtml).toContain('rel="noopener noreferrer"');
    expect(externalHtml).toContain('target="_blank"');
  });
});
