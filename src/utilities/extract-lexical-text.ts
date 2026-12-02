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

/**
 * Character length of the first non-empty top-level paragraph in a Lexical
 * document. Used to gate the multi-line woodcut drop cap so punchy 1-line
 * opening hooks don't leave an awkward L-shaped void beside a 3-line initial.
 */
export function getFirstParagraphLength(content: unknown): number {
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    return 0;
  }
  const root = "root" in content ? content.root : null;
  if (!root || typeof root !== "object" || !("children" in root)) {
    return 0;
  }
  const children = Array.isArray(root.children) ? root.children : [];
  for (const child of children) {
    if (
      child &&
      typeof child === "object" &&
      "type" in child &&
      child.type === "paragraph"
    ) {
      const text = extractLexicalText(child).trim();
      if (text.length > 0) {
        return text.length;
      }
    }
  }
  return 0;
}
