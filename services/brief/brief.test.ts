import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rankForReader, spokenName } from "./rankStories";

const story = (id: string, category: string, title = id) => ({ id, title, summary: "", category });

describe("rankForReader", () => {
  const stories = [
    story("top", "Politics"),
    story("mid", "Economy"),
    story("bank", "Business", "HDFC Bank raises deposit rates"),
    story("last", "Sport"),
  ];

  it("keeps the order of importance for a new reader", () => {
    const ranked = rankForReader(stories, { categories: new Map(), companies: [] }, 3);
    assert.deepEqual(ranked.map((row) => [row.id, row.reason]), [["top", null], ["mid", null], ["bank", null]]);
  });

  it("lifts followed companies and liked categories, sinks disliked ones, and says why", () => {
    const ranked = rankForReader(
      stories,
      { categories: new Map([["economy", 2], ["politics", -2]]), companies: ["HDFC BANK LTD"] },
      4,
    );
    assert.deepEqual(ranked.map((row) => row.id), ["bank", "mid", "last", "top"]);
    assert.equal(ranked[0]!.reason, "You follow HDFC BANK");
    assert.equal(ranked[1]!.reason, "You like Economy stories");
  });

  it("matches whole names only", () => {
    const ranked = rankForReader(
      [story("a", "x", "Coalition talks resume"), story("b", "x", "Coal output rises")],
      { categories: new Map(), companies: ["COAL LTD"] },
      2,
    );
    assert.deepEqual(ranked.map((row) => row.id), ["b", "a"]);
  });
});

describe("spokenName", () => {
  it("drops legal suffixes", () => {
    assert.equal(spokenName("TATA MOTORS LIMITED"), "tata motors");
  });
});
