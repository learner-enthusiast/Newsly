import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeSerpArticles, slimSerpPayloadForNormalize } from "@/services/news/normalizeArticles";
import { unpackNewsClusters } from "./newsClusters";

const article = (name: string, slug = name) => ({
  title: `${name} on rates`,
  link: `https://${slug}.example/rates`,
  source: { name },
});

const payload = {
  news_results: [
    { position: 1, title: "Rates", stories: [article("Mint"), article("Hindu"), article("Reuters")] },
    { position: 2, highlight: article("CNN"), stories: [article("CNN")] },
    { position: 3, ...article("Solo") },
    { position: 4, title: "Nothing to open" },
  ],
};

type Rows = { news_results: Array<{ link: string; coverage?: number }> };

describe("unpackNewsClusters", () => {
  it("lifts out every article, leads first, and counts outlets", () => {
    const { news_results: rows } = unpackNewsClusters(payload) as Rows;
    assert.deepEqual(
      rows.map((row) => [new URL(row.link).hostname.split(".")[0], row.coverage]),
      [["mint", 3], ["cnn", 1], ["solo", undefined], ["hindu", undefined], ["reuters", undefined]],
    );
  });

  it("leaves other payloads alone", () => {
    assert.equal(unpackNewsClusters(null), null);
    const web = { organic_results: [] };
    assert.equal(unpackNewsClusters(web), web);
  });

  it("reaches the article list, with widely covered events weighted up", () => {
    const googleNewsPayload = slimSerpPayloadForNormalize(unpackNewsClusters(payload));
    const links = normalizeSerpArticles({ googleNewsPayload, googleSearchPayload: null });
    assert.equal(links.length, 5);
    assert.equal(links.find((link) => link.url.includes("mint"))?.selectionWeight, 1.2);
    assert.equal(links.find((link) => link.url.includes("solo"))?.selectionWeight, undefined);
  });
});
