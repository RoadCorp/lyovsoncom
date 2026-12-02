function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

const LEADING_PUNCTUATION = /^[\s,.:;–—-]+/u;
const TRAILING_PUNCTUATION = /[\s,.:;–—-]+$/u;

/**
 * Strips redundant creator and release-year echoes from raw catalogue stubs
 * (e.g. "science fiction novel by James S. A. Corey" or "2003 novel by Jim Butcher")
 * when those fields are already displayed right above the description.
 * Preserves full prose descriptions untouched.
 */
export function cleanReferenceDescription(
  description: string | null | undefined,
  options: { creator?: string | null; year?: number | null }
): string | null {
  const raw = description?.trim();
  if (!raw) {
    return null;
  }

  // Only tidy short single-clause catalogue stubs; keep real prose descriptions.
  if (raw.length > 90) {
    return raw;
  }

  let cleaned = raw;

  if (options.creator?.trim()) {
    const byCreator = new RegExp(
      `\\s+by\\s+${escapeRegex(options.creator.trim())}\\.?$`,
      "iu"
    );
    cleaned = cleaned.replace(byCreator, "");
  }

  if (options.year) {
    const leadingYear = new RegExp(`^${options.year}\\s+`, "u");
    cleaned = cleaned.replace(leadingYear, "");
  }

  cleaned = cleaned
    .replace(LEADING_PUNCTUATION, "")
    .replace(TRAILING_PUNCTUATION, "")
    .trim();

  if (!cleaned) {
    return null;
  }

  // Capitalize the leading letter when a lowercase Wikidata stub was trimmed.
  if (cleaned !== raw) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  return raw;
}
