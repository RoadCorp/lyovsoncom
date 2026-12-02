import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Activity } from "@/payload-types";
import { getLatestActivities } from "./get-activity";

const mockFind = vi.hoisted(() => vi.fn());

vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));

vi.mock("@/utilities/payload-client", () => ({
  getPayloadClient: async () => ({
    find: mockFind,
  }),
}));

const SAMPLE_ACTIVITIES = [
  {
    id: 50,
    activityType: "listen",
    finishedAt: null,
    startedAt: "2026-11-25T12:00:00.000Z",
    publishedAt: "2026-11-25T12:00:00.000Z",
  },
  {
    id: 51,
    activityType: "listen",
    finishedAt: null,
    startedAt: "2026-11-29T12:00:00.000Z",
    publishedAt: "2026-11-29T12:00:00.000Z",
  },
  {
    id: 52,
    activityType: "play",
    finishedAt: null,
    startedAt: "2026-11-19T12:00:00.000Z",
    publishedAt: "2026-11-19T12:00:00.000Z",
  },
  {
    id: 58,
    activityType: "watch",
    finishedAt: "2026-11-21T12:00:00.000Z",
    startedAt: "2026-11-10T12:00:00.000Z",
    publishedAt: "2026-11-21T12:00:00.000Z",
  },
] as unknown as Activity[];

describe("getLatestActivities display-date ordering", () => {
  beforeEach(() => {
    mockFind.mockReset();
    mockFind.mockImplementation(
      (args: { where?: { id?: { in?: number[] } } }) => {
        const ids = args.where?.id?.in;
        const docs = ids
          ? SAMPLE_ACTIVITIES.filter((item) => ids.includes(item.id))
          : SAMPLE_ACTIVITIES;
        return Promise.resolve({
          docs,
          totalDocs: docs.length,
          limit: docs.length,
          totalPages: 1,
          page: 1,
          pagingCounter: 1,
          hasPrevPage: false,
          hasNextPage: false,
          prevPage: null,
          nextPage: null,
        });
      }
    );
  });

  it("sorts mixed in-progress and finished activities strictly by their displayed date descending", async () => {
    const result = await getLatestActivities(4);
    expect(result.docs.map((item) => item.id)).toEqual([51, 50, 58, 52]);
  });
});
