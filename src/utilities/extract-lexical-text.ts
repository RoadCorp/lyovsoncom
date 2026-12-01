function getNestedLexicalContent(content: Record<string, unknown>): unknown {
  if ("root" in content && content.root) {
    return content.root;
  }

  if ("children" in content && content.children) {
    return content.children;
  }

  if ("content" in content && content.content) {
    return content.content;
  }

  return null;
}

export function extractLexicalText(content: unknown): string {
  if (!content) {
    return "";
  }

  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content.map(extractLexicalText).join(" ");
  }

  if (typeof content !== "object") {
    return "";
  }

  if ("text" in content && typeof content.text === "string") {
    return content.text;
  }

  const nestedContent = getNestedLexicalContent(
    content as Record<string, unknown>
  );
  return nestedContent ? extractLexicalText(nestedContent) : "";
}

/**
 * Returns a rich-text caption only when it has text. Clearing a caption in
 * the editor saves an empty paragraph, which would otherwise render an
 * empty caption box.
 */
export function captionWithText<T>(caption: T | null | undefined): T | null {
  return caption && extractLexicalText(caption).trim() ? caption : null;
}
