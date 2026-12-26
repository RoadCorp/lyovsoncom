import type { Payload } from "payload";
import { describe, expect, it, vi } from "vitest";
import type { Reference } from "@/payload-types";
import { hydrateReferenceImages } from "./hydrate-reference-images";

function payloadWith(docs: Record<string, Array<{ id: number }>>) {
  const find = vi.fn(
    ({
      collection,
      where,
    }: {
      collection: string;
      where: { id: { in: number[] } };
    }) =>
      Promise.resolve({
        docs: (docs[collection] ?? []).filter(({ id }) =>
          where.id.in.includes(id)
        ),
      })
  );
  return { find, payload: { find } as unknown as Payload };
}

describe("hydrateReferenceImages", () => {
  it("fills a joined match's teams and both crests in two reads", async () => {
    const { find, payload } = payloadWith({
      media: [{ id: 70 }, { id: 71 }, { id: 72 }],
      references: [
        { id: 2, image: 71 } as never,
        { id: 3, image: 72 } as never,
      ],
    });
    const match = { id: 1, type: "match", image: 70, home: 2, away: 3 };
    await hydrateReferenceImages(payload, [match as unknown as Reference]);
    expect(match).toMatchObject({
      image: { id: 70 },
      home: { id: 2, image: { id: 71 } },
      away: { id: 3, image: { id: 72 } },
    });
    expect(find).toHaveBeenCalledTimes(2);
  });

  it("reads nothing when every picture is there", async () => {
    const { find, payload } = payloadWith({});
    const book = { id: 1, type: "book", image: { id: 70 } };
    await hydrateReferenceImages(payload, [book as unknown as Reference]);
    expect(find).not.toHaveBeenCalled();
  });

  it("passes over a relation emptied by a deleted reference", async () => {
    const { find, payload } = payloadWith({});
    await hydrateReferenceImages(payload, [null, undefined, 7]);
    expect(find).not.toHaveBeenCalled();
  });
});
