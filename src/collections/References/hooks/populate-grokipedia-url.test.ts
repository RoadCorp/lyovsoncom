import { afterEach, describe, expect, it, vi } from "vitest";
import { populateGrokipediaUrlHook } from "./populate-grokipedia-url";

afterEach(() => vi.unstubAllGlobals());

function run(args: {
  data: Record<string, unknown>;
  operation?: "create" | "update";
  originalDoc?: Record<string, unknown>;
}) {
  return populateGrokipediaUrlHook({
    data: args.data,
    operation: args.operation ?? "create",
    originalDoc: args.originalDoc,
  } as never);
}

function wikidataResponse(id: string, enwikiTitle: string) {
  return new Response(
    JSON.stringify({
      entities: {
        [id]: {
          sitelinks: { enwiki: { title: enwikiTitle } },
        },
      },
    }),
    { status: 200 }
  );
}

describe("populateGrokipediaUrlHook", () => {
  it("resolves Wikidata enwiki sitelink and stores verified Grokipedia URL on create", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(wikidataResponse("Q188695", "Dune (novel)"))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const data = await run({
      data: { title: "Dune", wikidataId: "Q188695" },
    });
    expect(data?.grokipediaUrl).toBe(
      "https://grokipedia.com/page/Dune_(novel)"
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("leaves grokipediaUrl unset when Grokipedia returns 404 or Wikidata is absent", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        wikidataResponse("Q57407419", "UEFA Conference League")
      )
      .mockResolvedValueOnce(new Response(null, { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);

    const missingPage = await run({
      data: { title: "UEFA Conference League", wikidataId: "Q57407419" },
    });
    expect(missingPage?.grokipediaUrl).toBeUndefined();

    const noWikidata = await run({
      data: { title: "Newcastle United vs Manchester United" },
    });
    expect(noWikidata?.grokipediaUrl).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("preserves an explicit URL or explicit null on create", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);

    const custom = await run({
      data: {
        grokipediaUrl: "https://grokipedia.com/page/Custom_Page",
        title: "Dune",
        wikidataId: "Q188695",
      },
    });
    expect(custom?.grokipediaUrl).toBe(
      "https://grokipedia.com/page/Custom_Page"
    );

    const cleared = await run({
      data: { grokipediaUrl: null, title: "Dune", wikidataId: "Q188695" },
    });
    expect(cleared?.grokipediaUrl).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fills on update when wikidataId is linked for the first time, without refilling clears", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(wikidataResponse("Q188695", "Dune (novel)"))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(wikidataResponse("Q188695", "Dune (novel)"))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const partialUpdate = await run({
      data: { wikidataId: "Q188695" },
      operation: "update",
      originalDoc: { grokipediaUrl: null, title: "Dune", wikidataId: null },
    });
    expect(partialUpdate?.grokipediaUrl).toBe(
      "https://grokipedia.com/page/Dune_(novel)"
    );

    const adminFormUpdate = await run({
      data: { grokipediaUrl: null, wikidataId: "Q188695" },
      operation: "update",
      originalDoc: { grokipediaUrl: null, title: "Dune", wikidataId: null },
    });
    expect(adminFormUpdate?.grokipediaUrl).toBe(
      "https://grokipedia.com/page/Dune_(novel)"
    );

    const explicitOnFirstLink = await run({
      data: {
        grokipediaUrl: "https://grokipedia.com/page/Custom_Page",
        wikidataId: "Q188695",
      },
      operation: "update",
      originalDoc: { grokipediaUrl: null, title: "Dune", wikidataId: null },
    });
    expect(explicitOnFirstLink?.grokipediaUrl).toBe(
      "https://grokipedia.com/page/Custom_Page"
    );

    const cleared = await run({
      data: { grokipediaUrl: "", title: "Dune", wikidataId: "Q188695" },
      operation: "update",
      originalDoc: {
        grokipediaUrl: "https://grokipedia.com/page/Dune_(novel)",
        title: "Dune",
        wikidataId: "Q188695",
      },
    });
    expect(cleared?.grokipediaUrl).toBe("");
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("re-resolves or clears a stale Grokipedia URL when wikidataId is changed on update", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(wikidataResponse("Q6535598", "Leviathan Wakes"))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(
        wikidataResponse("Q57407419", "UEFA Conference League")
      )
      .mockResolvedValueOnce(new Response(null, { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);

    const relinked = await run({
      data: {
        grokipediaUrl: "https://grokipedia.com/page/Dune_(novel)",
        wikidataId: "Q6535598",
      },
      operation: "update",
      originalDoc: {
        grokipediaUrl: "https://grokipedia.com/page/Dune_(novel)",
        wikidataId: "Q188695",
      },
    });
    expect(relinked?.grokipediaUrl).toBe(
      "https://grokipedia.com/page/Leviathan_Wakes"
    );

    const relinkedTo404 = await run({
      data: {
        grokipediaUrl: "https://grokipedia.com/page/Dune_(novel)",
        wikidataId: "Q57407419",
      },
      operation: "update",
      originalDoc: {
        grokipediaUrl: "https://grokipedia.com/page/Dune_(novel)",
        wikidataId: "Q188695",
      },
    });
    expect(relinkedTo404?.grokipediaUrl).toBeNull();

    const relinkedWithExplicitClear = await run({
      data: {
        grokipediaUrl: "",
        wikidataId: "Q6535598",
      },
      operation: "update",
      originalDoc: {
        grokipediaUrl: "https://grokipedia.com/page/Dune_(novel)",
        wikidataId: "Q188695",
      },
    });
    expect(relinkedWithExplicitClear?.grokipediaUrl).toBe("");
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});
