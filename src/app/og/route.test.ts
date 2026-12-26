import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const findByID = vi.hoisted(() => vi.fn());
const logError = vi.hoisted(() => vi.fn());

vi.mock("@/utilities/payload-client", () => ({
  getPayloadClient: async () => ({ findByID, logger: { error: logError } }),
}));

const PICTURE_URL = "https://store.public.blob.vercel-storage.com/cover.webp";

/** A point in the middle of the picture's square. */
const PICTURE_POINT = { height: 1, left: 315, top: 315, width: 1 };

const realFetch = globalThis.fetch;
const pictureResponse = vi.fn(
  (file: Buffer) => new Response(new Uint8Array(file))
);

async function render(query: string) {
  const response = await GET(
    new Request(`https://www.lyovson.com/og?${query}`)
  );
  const png = Buffer.from(await response.arrayBuffer());
  return { png, response };
}

/** The brightest red in a 32px corner ornament's square: gilt, or ground. */
async function cornerRed(png: Buffer, left: number, top: number) {
  const pixels = await sharp(png)
    .extract({ height: 32, left, top, width: 32 })
    .extractChannel("red")
    .raw()
    .toBuffer();
  return Math.max(...pixels);
}

async function pictureColour(png: Buffer) {
  const { data } = await sharp(png)
    .extract(PICTURE_POINT)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return [...data];
}

describe("dynamic /og image route", () => {
  beforeEach(async () => {
    const webp = await sharp({
      create: { background: "#00ff00", channels: 3, height: 400, width: 600 },
    })
      .webp()
      .toBuffer();
    vi.stubGlobal(
      "fetch",
      // Satori's own wasm loads through fetch too.
      vi.fn((input: string | URL | Request, init?: RequestInit) =>
        String(input) === PICTURE_URL && !init?.signal?.aborted
          ? Promise.resolve(pictureResponse(webp))
          : realFetch(input, init)
      )
    );
    findByID.mockResolvedValue({
      height: 400,
      id: 145,
      mimeType: "image/webp",
      url: PICTURE_URL,
      width: 600,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("renders a valid PNG Open Graph card with self-hosted fonts", async () => {
    const { png, response } = await render(
      "title=Archival+Editorial+Craft&eyebrow=Article&meta=Rafa+Ly%C3%B3vson+%C2%B7+Nov+2026"
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("image/png");
    expect(response.headers.get("cache-control")).toContain("public");
    // PNG magic signature: 89 50 4E 47 0D 0A 1A 0A
    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(png.byteLength).toBeGreaterThan(5000);
    expect(findByID).not.toHaveBeenCalled();
    // An ornament in each corner: 42px in from the card's edges.
    for (const [left, top] of [
      [42, 42],
      [1126, 42],
      [42, 556],
      [1126, 556],
    ] as const) {
      expect(await cornerRed(png, left, top)).toBeGreaterThan(120);
    }
  });

  it("sets the page's picture, a WebP upload, beside the title", async () => {
    const { png, response } = await render("title=Laurel&image=145");

    expect(findByID).toHaveBeenCalledWith(
      expect.objectContaining({ id: 145, overrideAccess: false })
    );
    expect(response.headers.get("cache-control")).toContain("public");
    const [red, green, blue] = await pictureColour(png);
    expect(green).toBeGreaterThan(240);
    expect(Math.max(red, blue)).toBeLessThan(15);
  });

  it("falls back to the title alone, uncached, when the file is gone", async () => {
    pictureResponse.mockReturnValueOnce(new Response(null, { status: 404 }));
    const { png, response } = await render("title=Laurel&image=145");

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(logError).toHaveBeenCalledOnce();
    const [, green] = await pictureColour(png);
    expect(green).toBeLessThan(100);
  });

  it("gives up on a file that stalls", async () => {
    const stalled = vi.spyOn(AbortSignal, "timeout");
    stalled.mockReturnValueOnce(AbortSignal.abort());
    const { png, response } = await render("title=Laurel&image=145");

    expect(stalled).toHaveBeenCalledOnce();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const [, green] = await pictureColour(png);
    expect(green).toBeLessThan(100);
  });

  it("takes a media id only, never an address to fetch", async () => {
    await render(`title=Laurel&image=${encodeURIComponent(PICTURE_URL)}`);

    expect(findByID).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalledWith(PICTURE_URL);
  });
});
