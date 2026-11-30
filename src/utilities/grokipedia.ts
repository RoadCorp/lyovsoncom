const GROKIPEDIA_ORIGIN = "https://grokipedia.com";
const GROKIPEDIA_URL = /^https:\/\/(?:www\.)?grokipedia\.com\/\S+$/u;
const WHITESPACE = /\s+/gu;

/**
 * Builds a Grokipedia article URL from an encyclopedia or reference title
 * using MediaWiki-style underscore slugs.
 */
export function buildGrokipediaUrl(
  title: string | null | undefined
): string | null {
  const trimmed = title?.trim();
  if (!trimmed) {
    return null;
  }

  const slug = encodeURIComponent(trimmed.replaceAll(WHITESPACE, "_"))
    .replaceAll("%3A", ":")
    .replaceAll("%2F", "/");

  return `${GROKIPEDIA_ORIGIN}/page/${slug}`;
}

export function validateGrokipediaUrl(value: unknown): string | true {
  if (!value) {
    return true;
  }
  if (typeof value === "string" && GROKIPEDIA_URL.test(value)) {
    try {
      const parsed = new URL(value);
      if (
        parsed.protocol === "https:" &&
        (parsed.hostname === "grokipedia.com" ||
          parsed.hostname === "www.grokipedia.com")
      ) {
        return true;
      }
    } catch {
      // Fall through to validation error message below.
    }
  }
  return "A Grokipedia URL, e.g. https://grokipedia.com/page/Dune_(novel)";
}
