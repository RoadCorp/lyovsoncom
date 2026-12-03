const LOCAL_DB_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

/**
 * Standard `pg` disables TLS unless `sslmode` is present, whereas Neon
 * rejects unencrypted connections. Default remote hosts to `verify-full`
 * while keeping local/CI Postgres connections and explicit `sslmode` values
 * untouched.
 */
export function resolvePostgresConnectionString(rawUrl: string): string {
  if (!rawUrl) {
    return "";
  }
  try {
    const parsed = new URL(rawUrl);
    if (
      !(
        parsed.searchParams.has("sslmode") ||
        LOCAL_DB_HOSTS.has(parsed.hostname)
      )
    ) {
      parsed.searchParams.set("sslmode", "verify-full");
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}
