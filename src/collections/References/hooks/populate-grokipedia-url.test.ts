import { afterEach, describe, expect, it, vi } from "vitest";
import { populateGrokipediaUrlHook } from "./populate-grokipedia-url";

afterEach(() => vi.unstubAllGlobals());

function run(args: {
  data: Record<string, unknown>;
  operation?: "create" | "update";
}) {
  return populateGrokipediaUrlHook({
    data: args.data,
    operation: args.operation ?? "create",
  } as never);
}

describe("populateGrokipediaUrlHook", () => {
  it("uses the Wikidata enwiki sitelink when available on create", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            entities: {
              Q188695: {
                sitelinks: { enwiki: { title: "Dune (novel)" } },
              },
            },
          }),
          { status: 200 }
        )
      )
    );

    const data = await run({
      data: { title: "Dune", wikidataId: "Q188695" },
    });
    expect(data?.grokipediaUrl).toBe(
      "https://grokipedia.com/page/Dune_(novel)"
    );
  });

  it("falls back to the title when Wikidata lookup fails or is absent", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("network down"))
    );

    const data = await run({
      data: { title: "Grand Theft Auto VI", wikidataId: "Q23648408" },
    });
    expect(data?.grokipediaUrl).toBe(
      "https://grokipedia.com/page/Grand_Theft_Auto_VI"
    );
  });

  it("preserves an explicit URL or explicit null on create", async () => {
    const custom = await run({
      data: {
        grokipediaUrl: "https://grokipedia.com/page/Custom_Page",
        title: "Dune",
      },
    });
    expect(custom?.grokipediaUrl).toBe(
      "https://grokipedia.com/page/Custom_Page"
    );

    const cleared = await run({
      data: { grokipediaUrl: null, title: "Dune" },
    });
    expect(cleared?.grokipediaUrl).toBeNull();
  });

  it("does not overwrite or refill on update", async () => {
    const updated = await run({
      data: { grokipediaUrl: "", title: "Dune" },
      operation: "update",
    });
    expect(updated?.grokipediaUrl).toBe("");
  });
});
