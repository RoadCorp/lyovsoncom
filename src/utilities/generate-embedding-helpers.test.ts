import { and, eq } from "@payloadcms/db-postgres/drizzle";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTextHash, generateEmbedding } from "./generate-embedding";
import {
  buildEmbeddingText,
  generateEmbeddingFor,
} from "./generate-embedding-helpers";
import { getSimilarPosts } from "./get-similar-posts";

vi.mock("./generate-embedding", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./generate-embedding")>()),
  generateEmbedding: vi.fn(),
}));
vi.mock("./get-similar-posts", () => ({ getSimilarPosts: vi.fn() }));

const post = {
  id: 29,
  slug: "the-vercel-stack",
  _status: "published",
  title: "The Vercel Stack",
  updatedAt: "2026-03-25T10:07:01.048Z",
  embedding_text_hash: null,
  content: {
    root: {
      type: "root",
      children: [
        { type: "paragraph", children: [{ type: "text", text: "Hello" }] },
      ],
    },
  },
};

const activity = {
  id: 42,
  _status: "published",
  visibility: "public",
  activityType: "read",
  updatedAt: "2026-03-25T10:07:01.048Z",
  embedding_text_hash: null,
  reference: {
    id: 7,
    title: "Dune",
    type: "book",
    creator: "Frank Herbert",
  },
};

interface UpdateCall {
  setArg: Record<string, unknown>;
  table: unknown;
  whereArg: unknown;
}

function makeReq(
  updatedRows: { id: number }[],
  {
    doc = post,
    recommendationDoc = { embedding_vector: "[0.1]", slug: post.slug },
  }: {
    doc?: Record<string, unknown>;
    recommendationDoc?: Record<string, unknown> | null;
  } = {}
) {
  const calls: UpdateCall[] = [];
  const tables = {
    posts: { id: "posts.id", updatedAt: "posts.updatedAt" },
    _posts_v: { parent: "_posts_v.parent", latest: "_posts_v.latest" },
    activities: { id: "activities.id", updatedAt: "activities.updatedAt" },
    _activities_v: {
      parent: "_activities_v.parent",
      latest: "_activities_v.latest",
    },
  };

  const update = vi.fn().mockImplementation((table: unknown) => ({
    set: (setArg: Record<string, unknown>) => ({
      where: (whereArg: unknown) => {
        calls.push({ table, setArg, whereArg });
        const result = Promise.resolve(updatedRows);
        return Object.assign(result, {
          returning: vi.fn().mockResolvedValue(updatedRows),
        });
      },
    }),
  }));

  const findByID = vi
    .fn()
    .mockResolvedValueOnce(doc)
    .mockResolvedValue(recommendationDoc);

  const req = {
    payload: {
      findByID,
      db: {
        tables,
        drizzle: { update },
      },
      logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
    },
  };

  return { req, calls, tables, update };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(generateEmbedding).mockResolvedValue({
    vector: Array.from({ length: 1536 }, () => 0.1),
    model: "text-embedding-3-small",
    dimensions: 1536,
  });
  vi.mocked(getSimilarPosts).mockResolvedValue([]);
});

describe("post embedding persistence", () => {
  it("leaves a document stale and skips version sync when it changed during generation", async () => {
    const { req, calls, tables } = makeReq([]);
    const result = await generateEmbeddingFor(
      "posts",
      29,
      req.payload as never
    );

    expect(calls).toHaveLength(1);
    expect(calls[0]?.table).toBe(tables.posts);
    expect(result).toEqual({ success: true, skipped: true });
    expect(req.payload.logger.warn).toHaveBeenCalled();
    expect(getSimilarPosts).not.toHaveBeenCalled();
  });

  it("mirrors embedding and recommendations onto the latest version row", async () => {
    vi.mocked(getSimilarPosts).mockResolvedValue([
      { id: 11 },
      { id: 8 },
      { id: 25 },
    ] as never);
    const { req, calls, tables } = makeReq([{ id: 29 }]);

    const result = await generateEmbeddingFor(
      "posts",
      29,
      req.payload as never
    );

    expect(result).toEqual({ success: true, skipped: false });
    expect(req.payload.logger.warn).not.toHaveBeenCalled();
    expect(calls).toHaveLength(4);

    // 1. Main posts table embedding write (optimistic-lock guarded)
    expect(calls[0]?.table).toBe(tables.posts);
    expect(calls[0]?.setArg).toMatchObject({
      embedding_model: "text-embedding-3-small",
      embedding_dimensions: 1536,
    });
    expect(calls[0]?.whereArg).toEqual(
      and(
        eq(tables.posts.id as never, 29),
        eq(tables.posts.updatedAt as never, post.updatedAt)
      )
    );

    // 2. Latest _posts_v row mirrors the exact same embedding values
    expect(calls[1]?.table).toBe(tables._posts_v);
    expect(calls[1]?.setArg).toEqual({
      version_embedding_vector: calls[0]?.setArg.embedding_vector,
      version_embedding_model: calls[0]?.setArg.embedding_model,
      version_embedding_dimensions: calls[0]?.setArg.embedding_dimensions,
      version_embedding_generated_at: calls[0]?.setArg.embedding_generated_at,
      version_embedding_text_hash: calls[0]?.setArg.embedding_text_hash,
    });
    expect(calls[1]?.whereArg).toEqual(
      and(
        eq(tables._posts_v.parent as never, 29),
        eq(tables._posts_v.latest as never, true)
      )
    );

    // 3. Main posts table recommendations write
    expect(calls[2]?.table).toBe(tables.posts);
    expect(calls[2]?.setArg).toEqual({ recommended_post_ids: [11, 8, 25] });
    expect(calls[2]?.whereArg).toEqual(eq(tables.posts.id as never, 29));

    // 4. Latest _posts_v row mirrors recommendations
    expect(calls[3]?.table).toBe(tables._posts_v);
    expect(calls[3]?.setArg).toEqual({
      version_recommended_post_ids: [11, 8, 25],
    });
    expect(calls[3]?.whereArg).toEqual(
      and(
        eq(tables._posts_v.parent as never, 29),
        eq(tables._posts_v.latest as never, true)
      )
    );
  });
});

describe("activity embedding persistence", () => {
  it("mirrors embedding fields onto the latest _activities_v row", async () => {
    const { req, calls, tables } = makeReq([{ id: 42 }], { doc: activity });

    const result = await generateEmbeddingFor(
      "activities",
      42,
      req.payload as never
    );

    expect(result).toEqual({ success: true, skipped: false });
    expect(calls).toHaveLength(2);
    expect(calls[0]?.table).toBe(tables.activities);
    expect(calls[1]?.table).toBe(tables._activities_v);
    expect(calls[1]?.setArg).toEqual({
      version_embedding_vector: calls[0]?.setArg.embedding_vector,
      version_embedding_model: calls[0]?.setArg.embedding_model,
      version_embedding_dimensions: calls[0]?.setArg.embedding_dimensions,
      version_embedding_generated_at: calls[0]?.setArg.embedding_generated_at,
      version_embedding_text_hash: calls[0]?.setArg.embedding_text_hash,
    });
    expect(calls[1]?.whereArg).toEqual(
      and(
        eq(tables._activities_v.parent as never, 42),
        eq(tables._activities_v.latest as never, true)
      )
    );
  });
});

describe("unchanged text", () => {
  it("skips the provider unless forced", async () => {
    const hash = createTextHash(buildEmbeddingText("posts", post as never));
    const { req } = makeReq([{ id: 29 }], {
      doc: { ...post, embedding_text_hash: hash },
    });
    req.payload.findByID
      .mockReset()
      .mockResolvedValueOnce({ ...post, embedding_text_hash: hash })
      .mockResolvedValueOnce({ ...post, embedding_text_hash: hash })
      .mockResolvedValueOnce({ embedding_vector: "[0.1]", slug: post.slug });

    expect(
      await generateEmbeddingFor("posts", 29, req.payload as never)
    ).toEqual({ success: true, skipped: true });
    expect(generateEmbedding).not.toHaveBeenCalled();

    expect(
      await generateEmbeddingFor("posts", 29, req.payload as never, {
        force: true,
      })
    ).toEqual({ success: true, skipped: false });
    expect(generateEmbedding).toHaveBeenCalledOnce();
  });
});
