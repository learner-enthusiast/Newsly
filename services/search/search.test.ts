import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { citedAnswer, fuseRankings } from "./rankHits";

describe("fuseRankings", () => {
  it("puts an item found by both searches first and lists it once", () => {
    assert.deepEqual(
      fuseRankings(
        [
          ["a", "b"],
          ["c", "b"],
        ],
        (item) => item,
      ),
      ["b", "a", "c"],
    );
  });
});

describe("citedAnswer", () => {
  it("links real passages and drops sentences that have none", () => {
    assert.equal(
      citedAnswer(
        [
          { text: "Rates held.", passages: [1, 1, 9] },
          { text: "Made up.", passages: [] },
          { text: "Also made up.", passages: [0, 7] },
          { text: "Inflation fell.", passages: [2, 1] },
        ],
        ["/a", "/b"],
      ),
      "Rates held. [[1]](/a) Inflation fell. [[2]](/b) [[1]](/a)",
    );
  });
});
