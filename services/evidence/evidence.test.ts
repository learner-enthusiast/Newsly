import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildEvidenceBlocks, isQuoteFrom, storyPlainText } from "./evidenceText";
import { verifyEvidence } from "./verifyEvidence";

const STORY = `## Rates

The **RBI** kept the repo rate at 5.25%. Inflation eased to 3.1%
in November.

- Analysts expect a [cut](https://a.com) in February.`;

const sources = [
  { id: "a", text: "The RBI on Friday kept the repo rate \u201cunchanged\u201d at 5.25%." },
  { id: "b", text: "November inflation came in at **3.4%**, the ministry said." },
];

describe("isQuoteFrom", () => {
  it("ignores Markdown, quote style and spacing, but not wording", () => {
    assert.equal(isQuoteFrom('kept the repo rate "unchanged"  at 5.25%', sources[0]!.text), true);
    assert.equal(isQuoteFrom("inflation came in at 3.4%", sources[1]!.text), true);
    assert.equal(isQuoteFrom("inflation came in at 3.1%", sources[1]!.text), false);
    assert.equal(isQuoteFrom("3.4%", sources[1]!.text), false);
  });
});

describe("verifyEvidence", () => {
  it("drops invented sentences, invented quotes and unknown sources", () => {
    const verified = verifyEvidence(storyPlainText(STORY), sources, {
      claims: [
        {
          sentence: "Inflation eased to 3.1% in November.",
          evidence: [
            { sourceNumber: 2, quote: "November inflation came in at 3.4%", stance: "contradicts" },
            { sourceNumber: 1, quote: "Inflation eased to 3.1%", stance: "supports" },
            { sourceNumber: 9, quote: "November inflation came in", stance: "supports" },
          ],
        },
        {
          sentence: "The RBI kept the repo rate at 5.25%.",
          evidence: [{ sourceNumber: 1, quote: "The RBI on Friday kept", stance: "supports" }],
        },
        {
          sentence: "The RBI raised rates.",
          evidence: [{ sourceNumber: 1, quote: "The RBI on Friday kept", stance: "supports" }],
        },
      ],
    });
    assert.deepEqual(
      verified.map((claim) => [claim.position, claim.sourceId, claim.stance]),
      [
        [0, "a", "supports"],
        [1, "b", "contradicts"],
      ],
    );
  });
});

describe("buildEvidenceBlocks", () => {
  it("marks each claim in place and keeps all other text", () => {
    const blocks = buildEvidenceBlocks(STORY, [
      { sentence: "The RBI kept the repo rate at 5.25%." },
      { sentence: "Analysts expect a cut in February." },
    ]);
    assert.deepEqual(blocks.map((block) => block.kind), ["heading", "paragraph", "item"]);
    assert.deepEqual(blocks[1]?.segments, [
      { text: "The RBI kept the repo rate at 5.25%.", claim: 0 },
      { text: " Inflation eased to 3.1% in November." },
    ]);
    assert.deepEqual(blocks[2]?.segments, [
      { text: "Analysts expect a cut in February.", claim: 1 },
    ]);
  });
});
