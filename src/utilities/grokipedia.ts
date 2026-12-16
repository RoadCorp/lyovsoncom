const GROKIPEDIA_ORIGIN = "https://grokipedia.com";
const GROKIPEDIA_URL = /^https:\/\/(?:www\.)?grokipedia\.com\/\S+$/u;
const GROKIPEDIA_USER_AGENT = "lyovson.com (https://www.lyovson.com)";
const VERIFY_TIMEOUT_MS = 5000;
const WHITESPACE = /\s+/gu;

/**
 * Builds a Grokipedia article URL from an English Wikipedia / Wikidata title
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
          parsed.hostname === "www.grokipedia.com") &&
        parsed.pathname.length > 1
      ) {
        return true;
      }
    } catch {
      // Fall through to validation error message below.
    }
  }
  return "A Grokipedia URL, e.g. https://grokipedia.com/page/Dune_(novel)";
}

/**
 * Verifies via HEAD that a Grokipedia URL resolves to a live article on
 * grokipedia.com (real 404s, off-domain redirects, and network failures
 * return null so references never store dead links).
 */
export async function verifyGrokipediaUrl(
  url: string,
  fetchImpl: typeof fetch = fetch
): Promise<string | null> {
  if (validateGrokipediaUrl(url) !== true) {
    return null;
  }

  try {
    const response = await fetchImpl(url, {
      headers: { "User-Agent": GROKIPEDIA_USER_AGENT },
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const finalUrl = response.url || url;
    return validateGrokipediaUrl(finalUrl) === true ? finalUrl : null;
  } catch {
    return null;
  }
}

/**
 * Builds and verifies a Grokipedia article URL from a Wikidata enwiki title.
 */
export async function resolveVerifiedGrokipediaUrl(
  enwikiTitle: string | null | undefined,
  fetchImpl: typeof fetch = fetch
): Promise<string | null> {
  const candidate = buildGrokipediaUrl(enwikiTitle);
  if (!candidate) {
    return null;
  }
  return await verifyGrokipediaUrl(candidate, fetchImpl);
}
