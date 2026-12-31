import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ToolCallCacheStore } from "@/clients/callTool";
import { absoluteDate, firecrawlSearchFallback, splitWhen } from "./firecrawlFallback";
import { cachedSearch, isCacheableSearch } from "./searchCache";

function memoryCache(): ToolCallCacheStore & { size: () => number } {
  const rows = new Map<string, unknown>();
  return {
    get: async (key) => rows.get(key),
    set: async (key, _tool, value) => void rows.set(key, value),
    size: () => rows.size,
  };
}

describe("cachedSearch", () => {
  it("shares parallel searches and reuses the result", async () => {
    const cache = memoryCache();
    let calls = 0;
    const search = (params: Record<string, unknown>) =>
      cachedSearch({
        tool: "t",
        params,
        ttlMs: 1000,
        cache,
        run: async () => ({ news_results: [++calls] }),
      });
    await Promise.all([search({ q: "a" }), search({ q: "a" })]);
    assert.deepEqual(await search({ q: "a", timeout: 5 }), { news_results: [1] });
    await search({ q: "b" });
    await search({ q: "a", no_cache: true });
    assert.equal(calls, 3);
  });

  it("uses the backup when the main provider fails, without caching it", async () => {
    const cache = memoryCache();
    const failing = {
      tool: "t",
      params: { q: "x" },
      ttlMs: 1000,
      cache,
      run: async () => {
        throw new Error("quota");
      },
    };
    assert.deepEqual(
      await cachedSearch({ ...failing, fallback: async () => ({ ok: true }) }),
      { ok: true },
    );
    assert.equal(cache.size(), 0);
    await assert.rejects(cachedSearch({ ...failing, fallback: async () => null }), /quota/);
    await assert.rejects(
      cachedSearch({
        ...failing,
        fallback: async () => {
          throw new Error("backup down");
        },
      }),
      /quota/,
    );
  });

  it("does not cache errors or an expiring AI Overview token", () => {
    assert.equal(isCacheableSearch({ error: "no results" }), false);
    assert.equal(isCacheableSearch({ ai_overview: { page_token: "t" } }), false);
    assert.equal(
      isCacheableSearch({ ai_overview: { page_token: "t", text_blocks: [] } }),
      true,
    );
    assert.equal(isCacheableSearch({ organic_results: [] }), true);
  });
});

describe("firecrawlSearchFallback", () => {
  it("translates the time filter and relative dates", () => {
    assert.deepEqual(splitWhen("rbi rate when:1d"), { query: "rbi rate", tbs: "qdr:d" });
    assert.deepEqual(splitWhen("rbi when:7d site:a.com"), {
      query: "rbi site:a.com",
      tbs: "qdr:d7",
    });
    const now = new Date("2026-01-02T12:00:00Z");
    assert.equal(absoluteDate("3 hours ago", now), "2026-01-02T09:00:00.000Z");
    assert.equal(absoluteDate("Jan 1, 2026", now), "Jan 1, 2026");
  });

  it("returns the SerpApi news shape", async () => {
    const payload = await firecrawlSearchFallback(
      "news",
      { q: "rbi when:1d", gl: "in" },
      async (params) => {
        assert.equal(params.country, "IN");
        assert.equal(params.query, "rbi");
        return {
          news: [{ title: "T", url: "https://www.a.com/x", snippet: "S" }, { title: "no url" }],
        };
      },
    );
    const rows = payload?.news_results as Array<Record<string, unknown>>;
    assert.equal(rows.length, 1);
    assert.equal(rows[0]?.link, "https://www.a.com/x");
    assert.equal(rows[0]?.source, "a.com");
  });

  it("declines a later page and a search without a query", async () => {
    const never = async () => assert.fail("must not search");
    assert.equal(await firecrawlSearchFallback("web", { q: "a", start: 10 }, never), null);
    assert.equal(await firecrawlSearchFallback("news", { topic_token: "t" }, never), null);
  });
});
