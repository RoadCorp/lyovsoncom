export const MAX_SEARCH_QUERY_LENGTH = 200;

export function normalizeSearchQuery(
  value: string | string[] | undefined
): string {
  const query = Array.isArray(value) ? value[0] : value;
  return query?.trim() || "";
}
