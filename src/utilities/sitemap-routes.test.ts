import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Activity, Post, Reference } from "@/payload-types";
import { getContentRoutes } from "./sitemap-routes";

const mockFind = vi.hoisted(() => vi.fn());

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/utilities/payload-client", () => ({
  getPayloadClient: async () => ({ find: mockFind }),
}));

const reference = (id: number, slug: string) =>
  ({
    id,
    slug,
    type: "book",
    updatedAt: "2026-01-01T00:00:00.000Z",
  }) as Reference;

const activity = (fields: Partial<Activity>) =>
  ({
    activityType: "read",
    updatedAt: "2026-01-02T00:00:00.000Z",
    ...fields,
  }) as Activity;

const post = (fields: Partial<Post>) =>
  ({
    createdAt: "2026-02-01T00:00:00.000Z",
    updatedAt: "2026-06-01T00:00:00.000Z",
    ...fields,
  }) as Post;

const notes = (text: string) =>
  ({
    root: {
      children: [{ children: [{ text, type: "text" }], type: "paragraph" }],
    },
  }) as unknown as Activity["notes"];

async function referenceEntries(activities: Activity[], posts: Post[] = []) {
  const routes = await getContentRoutes(
    { activities, lyovsons: [], posts, projects: [], topics: [] },
    new Date("2026-12-01T00:00:00.000Z")
  );
  return routes
    .filter(({ url }) => url.includes("/references/"))
    .map(({ lastModified, url }) => [
      url.split("/references/")[1],
      new Date(lastModified ?? 0).toISOString().slice(0, 10),
    ]);
}

describe("reference pages in the sitemap", () => {
  beforeEach(() => mockFind.mockReset());

  it("lists only references with a written note or review, without reading each page", async () => {
    const entries = await referenceEntries([
      activity({ notes: notes("Loved it"), reference: reference(1, "noted") }),
      activity({
        reference: reference(2, "reviewed"),
        reviews: [{ lyovson: 1, note: "Good" }],
      }),
      activity({
        notes: notes(" "),
        reference: reference(3, "rated"),
        reviews: [{ lyovson: 1, note: " ", rating: 9 }],
      }),
    ]);

    expect(entries.map(([slug]) => slug)).toEqual(["noted", "reviewed"]);
    expect(mockFind).not.toHaveBeenCalled();
  });

  it("dates a reference by its newest activity or citing post", async () => {
    const written = (id: number, slug: string) =>
      activity({ notes: notes("Yes"), reference: reference(id, slug) });

    const entries = await referenceEntries(
      [
        written(1, "relogged"),
        activity({
          reference: reference(1, "relogged"),
          updatedAt: "2026-05-01T00:00:00.000Z",
        }),
        written(2, "cited"),
        written(3, "reviewed"),
        written(4, "alone"),
      ],
      [
        post({ publishedAt: "2026-03-01T00:00:00.000Z", references: [2] }),
        post({ reference: [3] }),
      ]
    );

    expect(entries).toEqual([
      ["relogged", "2026-05-01"],
      ["cited", "2026-03-01"],
      ["reviewed", "2026-02-01"],
      ["alone", "2026-01-02"],
    ]);
  });
});
