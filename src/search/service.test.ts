import type { SQL } from "@payloadcms/db-vercel-postgres/drizzle";
import { PgDialect } from "@payloadcms/db-vercel-postgres/drizzle/pg-core";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/search/route";
import { generateEmbedding } from "@/utilities/generate-embedding";
import { getPayloadClient } from "@/utilities/payload-client";
import {
  hydrateSearchResults,
  isDirectSearchMatch,
  partitionSearchResults,
  runHybridSearch,
  SearchInputError,
  validateSearchInput,
} from "./service";
import { SEARCH_MAX_SEMANTIC_DISTANCE } from "./sql";

vi.mock("@/utilities/payload-client", () => ({ getPayloadClient: vi.fn() }));
vi.mock("@/utilities/api-telemetry", () => ({ logApiTelemetry: vi.fn() }));
// Vitest does not compile "use cache"; cacheLife() would throw outside it.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
vi.mock("@/utilities/generate-embedding", () => ({
  EMBEDDING_VECTOR_DIMENSIONS: 1536,
  generateEmbedding: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
});
afterEach(() => vi.unstubAllEnvs());

describe("search input validation", () => {
  it.each([Number.NaN, Number.POSITIVE_INFINITY, 1.5, 0, -1, 51])(
    "rejects invalid limit %s before database or embedding work",
    (limit) => {
      expect(() => runHybridSearch("books", { limit })).toThrow(
        SearchInputError
      );
      expect(getPayloadClient).not.toHaveBeenCalled();
      expect(generateEmbedding).not.toHaveBeenCalled();
    }
  );

  it.each([null, "", "  "])("rejects an empty query %s", (query) => {
    expect(() => runHybridSearch(query, { limit: 10 })).toThrow(
      SearchInputError
    );
    expect(getPayloadClient).not.toHaveBeenCalled();
    expect(generateEmbedding).not.toHaveBeenCalled();
  });

  it.each([1, 10, 50])(
    "accepts valid limit %s and trims the query",
    (limit) => {
      expect(validateSearchInput("  books  ", limit)).toBe("books");
    }
  );
});

describe("search API limits", () => {
  it.each(["NaN", "Infinity", "1.5", "12abc", "", "0", "51"])(
    "returns 400 for limit=%s without paid or database work",
    async (limit) => {
      const params = new URLSearchParams({ q: "books", limit });
      const response = await GET(
        new NextRequest(`https://www.lyovson.com/api/search?${params}`)
      );

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ results: [], count: 0 });
      expect(getPayloadClient).not.toHaveBeenCalled();
      expect(generateEmbedding).not.toHaveBeenCalled();
    }
  );
});

const createdAt = new Date("2026-09-01T12:00:00Z");
const row = {
  collection: "posts",
  id: 1,
  title: "A book",
  slug: "a-book",
  description: null,
  featured_image_id: null,
  created_at: createdAt,
  updated_at: createdAt,
  semantic_rank: 1n,
  fts_rank: null,
  fuzzy_rank: 2n,
  combined_score: "0.75",
};

describe("search execution", () => {
  const execute = vi.fn<(query: SQL) => Promise<{ rows: (typeof row)[] }>>();

  beforeEach(() => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    execute.mockReset().mockResolvedValue({ rows: [row] });
    vi.mocked(getPayloadClient).mockResolvedValue({
      db: { drizzle: { execute } },
      logger: { warn: vi.fn() },
    } as never);
    vi.mocked(generateEmbedding).mockResolvedValue({
      vector: Array.from({ length: 1536 }, () => 0),
      model: "test-model",
      dimensions: 1536,
    });
  });

  it.each([null, " Rafa "])(
    "returns serializable results for scope %s",
    async (scope) => {
      const params = new URLSearchParams({ q: "  books  " });
      if (scope) {
        params.set("scope", scope);
      }
      const response = await GET(
        new NextRequest(`https://www.lyovson.com/api/search?${params}`)
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        query: "books",
        count: 1,
        results: [
          {
            id: 1,
            combined_score: 0.75,
            semantic_rank: 1,
            fuzzy_rank: 2,
            created_at: createdAt.toISOString(),
          },
        ],
      });
      expect(generateEmbedding).toHaveBeenCalledWith("books");
      expect(execute).toHaveBeenCalledTimes(1);
      const [[statement]] = execute.mock.calls;
      const query = new PgDialect().sqlToQuery(statement);
      expect(query.params).toContain("books");
      // The scope is a bound parameter, never SQL text, and only when given.
      expect(query.params.includes("rafa")).toBe(scope !== null);
      expect(query.sql).not.toContain("rafa");
      expect(query.sql).toContain("deleted_at IS NULL");
      expect(query.params).toContain(SEARCH_MAX_SEMANTIC_DISTANCE);
      expect(query.sql).toContain(
        "ranked_results.fts_rank IS NOT NULL OR ranked_results.fuzzy_rank IS NOT NULL"
      );
    }
  );

  it("blocks scripted search requests before database or provider work", async () => {
    const response = await GET(
      new NextRequest("https://www.lyovson.com/api/search?q=books", {
        headers: { "user-agent": "python-requests" },
      })
    );
    expect(response.status).toBe(403);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(getPayloadClient).not.toHaveBeenCalled();
    expect(generateEmbedding).not.toHaveBeenCalled();
  });

  it.each([
    ["the provider fails", () => Promise.reject(new Error("Unavailable"))],
    [
      "the embedding has the wrong size",
      () =>
        Promise.resolve({ vector: [0], model: "test-model", dimensions: 1 }),
    ],
  ])("falls back to full-text search when %s", async (_label, embed) => {
    vi.mocked(generateEmbedding).mockImplementation(embed as never);
    const response = await GET(
      new NextRequest("https://www.lyovson.com/api/search?q=books")
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ count: 1 });
    const [[statement]] = execute.mock.calls;
    const query = new PgDialect().sqlToQuery(statement);
    // The embedding parameter is NULL, so the SQL skips semantic ranking.
    expect(query.params).toContain(null);
    expect(query.params).toContain("books");
  });

  it("skips the provider entirely when no API key is configured", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    const response = await GET(
      new NextRequest("https://www.lyovson.com/api/search?q=books")
    );
    expect(response.status).toBe(200);
    expect(generateEmbedding).not.toHaveBeenCalled();
    const [[statement]] = execute.mock.calls;
    expect(new PgDialect().sqlToQuery(statement).params).toContain(null);
  });

  it("rejects queries longer than 200 characters before any work", async () => {
    const response = await GET(
      new NextRequest(`https://www.lyovson.com/api/search?q=${"a".repeat(201)}`)
    );
    expect(response.status).toBe(400);
    expect(generateEmbedding).not.toHaveBeenCalled();
    expect(execute).not.toHaveBeenCalled();
  });

  it("reports database failures instead of a successful empty result", async () => {
    execute.mockRejectedValue(new Error("Unavailable"));
    const response = await GET(
      new NextRequest("https://www.lyovson.com/api/search?q=books")
    );
    expect(response.status).toBe(500);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const body = await response.json();
    expect(body).toMatchObject({ message: "Search failed", results: [] });
    expect(JSON.stringify(body)).not.toContain("Unavailable");
  });
});

describe("search result hydration", () => {
  it("keeps rank order across collections and drops documents no longer returned by public reads", async () => {
    const find = vi.fn().mockImplementation(({ collection }) =>
      Promise.resolve({
        docs: collection === "posts" ? [{ id: 2 }, { id: 1 }] : [{ id: 1 }],
      })
    );
    vi.mocked(getPayloadClient).mockResolvedValue({ find } as never);
    const result = {
      ...row,
      created_at: createdAt.toISOString(),
      updated_at: createdAt.toISOString(),
      semantic_rank: 1,
      fuzzy_rank: 2,
      combined_score: 0.75,
    };
    const hydrated = await hydrateSearchResults([
      { ...result, collection: "retired" },
      result,
      { ...result, collection: "activities" },
      { ...result, id: 2 },
    ]);
    expect(hydrated.map(({ type, data }) => [type, data.id])).toEqual([
      ["post", 1],
      ["activity", 1],
      ["post", 2],
    ]);
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "activities",
        where: {
          AND: expect.arrayContaining([
            {
              _status: { equals: "published" },
              visibility: { equals: "public" },
            },
          ]),
        },
      })
    );
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: "posts",
        where: {
          AND: expect.arrayContaining([{ _status: { equals: "published" } }]),
        },
      })
    );
  });

  it("does not initialize Payload for an empty search result", async () => {
    expect(await hydrateSearchResults([])).toEqual([]);
    expect(getPayloadClient).not.toHaveBeenCalled();
  });
});

describe("search match partitioning", () => {
  const base = {
    collection: "posts",
    id: 1,
    title: "Post",
    slug: "post",
    description: null,
    featured_image_id: null,
    created_at: createdAt.toISOString(),
    updated_at: createdAt.toISOString(),
    semantic_rank: 1,
    fts_rank: null,
    fuzzy_rank: null,
    combined_score: 0.4,
  };

  it("separates direct word/fuzzy matches from semantic-only related matches", () => {
    const ftsMatch = { ...base, id: 1, fts_rank: 1 };
    const fuzzyMatch = { ...base, id: 2, fuzzy_rank: 1 };
    const semanticOnly = { ...base, id: 3, semantic_rank: 1 };

    expect(isDirectSearchMatch(ftsMatch)).toBe(true);
    expect(isDirectSearchMatch(fuzzyMatch)).toBe(true);
    expect(isDirectSearchMatch(semanticOnly)).toBe(false);

    const { direct, related } = partitionSearchResults([
      ftsMatch,
      semanticOnly,
      fuzzyMatch,
    ]);
    expect(direct.map((item) => item.id)).toEqual([1, 2]);
    expect(related.map((item) => item.id)).toEqual([3]);
  });
});
