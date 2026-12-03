import { describe, expect, it } from "vitest";
import { resolvePostgresConnectionString } from "./postgres-url";

describe("resolvePostgresConnectionString", () => {
  it("adds sslmode=verify-full for remote hosts without sslmode", () => {
    expect(
      resolvePostgresConnectionString(
        "postgresql://user:pass@ep-cool-pooler.us-east-2.aws.neon.tech/neondb"
      )
    ).toBe(
      "postgresql://user:pass@ep-cool-pooler.us-east-2.aws.neon.tech/neondb?sslmode=verify-full"
    );
  });

  it("preserves existing query parameters and explicit sslmode values", () => {
    expect(
      resolvePostgresConnectionString(
        "postgres://user:pass@ep-cool-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
      )
    ).toBe(
      "postgres://user:pass@ep-cool-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
    );
  });

  it.each([
    "postgresql://postgres:postgres@localhost:5432/lyovsoncom_ci",
    "postgresql://postgres:postgres@127.0.0.1:5432/lyovsoncom_ci",
    "postgresql://postgres:postgres@[::1]:5432/lyovsoncom_ci",
  ])("leaves local Postgres connection %s untouched", (url) => {
    expect(resolvePostgresConnectionString(url)).toBe(url);
  });

  it("returns empty or unparseable values unchanged", () => {
    expect(resolvePostgresConnectionString("")).toBe("");
    expect(resolvePostgresConnectionString("not-a-url")).toBe("not-a-url");
  });
});
