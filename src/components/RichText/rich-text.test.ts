import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import RichText from "./index";

vi.mock("@/blocks/XPost/component", () => ({ XPostBlock: () => null }));

describe("stored rich text", () => {
  it("preserves paragraphs, combined emphasis and line breaks while escaping text", () => {
    const html = renderToStaticMarkup(
      createElement(RichText, {
        content: {
          root: {
            children: [
              {
                type: "paragraph",
                children: [
                  {
                    type: "text",
                    format: 3,
                    text: "<script>alert(1)</script>",
                  },
                  { type: "linebreak" },
                  { type: "text", text: "Next line" },
                ],
              },
              {
                type: "paragraph",
                children: [{ type: "text", text: "Second paragraph" }],
              },
            ],
          },
        },
      })
    );
    expect(html).toContain("<strong>");
    expect(html).toContain("<em>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>");
    expect(html).toContain("<br/>");
    expect(html).toContain("Next line");
    expect(html).toContain("Second paragraph");
  });

  it("keeps surrounding text readable when a stored block is no longer supported", () => {
    const html = renderToStaticMarkup(
      createElement(RichText, {
        content: {
          root: {
            children: [
              null,
              { type: "text", text: "Before" },
              { type: "block", fields: { blockType: "retired-widget" } },
              { type: "text", text: "After" },
            ],
          },
        },
      })
    );
    expect(html).toContain("Before");
    expect(html).toContain("Unsupported content block: retired-widget");
    expect(html).toContain("After");
  });

  it("renders horizontal rules and pasted URLs the editor turned into autolinks", () => {
    const html = renderToStaticMarkup(
      createElement(RichText, {
        content: {
          root: {
            children: [
              { type: "horizontalrule" },
              {
                type: "paragraph",
                children: [
                  {
                    type: "autolink",
                    fields: { linkType: "custom", url: "https://example.com" },
                    children: [{ type: "text", text: "example.com" }],
                  },
                ],
              },
            ],
          },
        },
      })
    );
    expect(html).toContain('class="knot-rule" role="separator"');
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain("example.com</a>");
  });

  it("renders only inline content in a link that stores blocks, and drops an empty link", () => {
    const text = (value: string) => ({ type: "text", text: value });
    const link = (...children: unknown[]) => ({
      type: "paragraph",
      children: [
        {
          type: "link",
          fields: { linkType: "custom", url: "https://example.com" },
          children,
        },
      ],
    });
    const html = renderToStaticMarkup(
      createElement(RichText, {
        content: {
          root: {
            children: [
              link({ type: "paragraph", children: [] }),
              link(
                { type: "heading", tag: "h3", children: [text("Title")] },
                { type: "paragraph", children: [text("One")] },
                { type: "paragraph", children: [text("Two")] }
              ),
            ],
          },
        },
      })
    );
    expect(html).toContain(
      '<p></p><p><a class="content-link" href="https://example.com">Title<br/>One<br/>Two</a></p>'
    );
  });

  it("assigns deduplicated anchor IDs and section links to h2 and h3 headings", () => {
    const html = renderToStaticMarkup(
      createElement(RichText, {
        content: {
          root: {
            children: [
              {
                type: "heading",
                tag: "h2",
                children: [{ type: "text", text: "Notes" }],
              },
              {
                type: "heading",
                tag: "h3",
                children: [{ type: "text", text: "Notes" }],
              },
            ],
          },
        },
      })
    );
    expect(html).toContain('id="notes"');
    expect(html).toContain('href="#notes"');
    expect(html).toContain('id="notes-2"');
    expect(html).toContain('href="#notes-2"');
    expect(html).toContain('id="notes">Notes</h2><a');
    expect(html).toContain('id="notes-2">Notes</h3><a');
  });
});
