import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scrapeUrlCached } from "@/services/firecrawl/scrapeUrls";

function fakeDeps(result: () => unknown) {
  const store = new Map<string, unknown>();
  const urls: string[] = [];
  return {
    urls,
    store,
    deps: {
      scrape: async ({ url }: { url: string }) => {
        urls.push(url);
        await new Promise((resolve) => setTimeout(resolve, 5));
        return result();
      },
      cache: {
        get: async (key: string) => store.get(key),
        set: async (key: string, _tool: string, value: unknown) => void store.set(key, value),
      },
    },
  };
}

describe("scrapeUrlCached", () => {
  it("shares one scrape between parallel callers and later ones", async () => {
    const fake = fakeDeps(() => ({ markdown: "Hi\u0000 there", metadata: { ogImage: "https://x.in/a.jpg" } }));
    await Promise.all([
      scrapeUrlCached("https://x.in/a", fake.deps),
      scrapeUrlCached("https://x.in/a#top", fake.deps),
    ]);
    const cached = await scrapeUrlCached("https://x.in/a", fake.deps);
    assert.deepEqual(fake.urls, ["https://x.in/a"]);
    assert.deepEqual(cached, {
      markdown: "Hi there",
      raw: { metadata: { ogImage: "https://x.in/a.jpg" } },
    });
  });

  it("does not cache empty pages or failures", async () => {
    let calls = 0;
    const fake = fakeDeps(() => {
      calls += 1;
      if (calls === 1) throw new Error("429");
      return { markdown: "" };
    });
    await assert.rejects(scrapeUrlCached("https://x.in/b", fake.deps), /429/);
    assert.equal((await scrapeUrlCached("https://x.in/b", fake.deps)).markdown, null);
    assert.equal(fake.store.size, 0);
  });
});
