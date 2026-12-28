import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { joinKeptLines, numberArticleLines, splitArticleLines } from "@/Agents/news/articleLines";
import { runNewsContentCleanerWith } from "@/Agents/news/NewsContentCleanerAgent";

const PAGE = [
  "[Home](https://x.in) [Markets](https://x.in/m)",
  "![logo](https://x.in/a_(1).png)",
  "# Repo rate rises to 6%",
  "",
  "The [RBI](https://rbi.org.in/a_(b)) raised rates by **50 bps**.",
  "[Card title\\",
  "\\",
  "Card text](https://x.in/ad)",
  "",
  "| City | Rate |",
  "| --- | --- |",
  "| Delhi | 6% |",
].join("\n");

describe("splitArticleLines", () => {
  it("drops images and link targets, and marks lines that were only a link", () => {
    assert.deepEqual(
      splitArticleLines(PAGE).map((line) => [line.isLink, line.text]),
      [
        [true, "Home Markets"],
        [false, "# Repo rate rises to 6%"],
        [false, "The RBI raised rates by **50 bps**."],
        [true, "Card title"],
        [true, "Card text"],
        [false, "| City | Rate |"],
        [false, "| --- | --- |"],
        [false, "| Delhi | 6% |"],
      ],
    );
  });

  it("splits an over-long paragraph and joins it back unchanged", () => {
    const paragraph = Array.from({ length: 60 }, (_, i) => `Sentence number ${i} costs Rs 1.5 lakh.`).join(" ");
    const lines = splitArticleLines(paragraph);
    assert.ok(lines.length > 1);
    assert.equal(joinKeptLines(lines, [{ start: 1, end: lines.length }]), paragraph);
  });

  it("stays fast on a large page with unmatched brackets", () => {
    const started = Date.now();
    splitArticleLines("[ text ".repeat(12_000));
    assert.ok(Date.now() - started < 2_000);
  });
});

describe("joinKeptLines", () => {
  it("accepts unsorted, overlapping, reversed and out-of-range ranges", () => {
    const lines = splitArticleLines("a1\nb2\nc3\nd4");
    assert.equal(
      joinKeptLines(lines, [{ start: 9, end: 4 }, { start: 2, end: 1 }, { start: 1, end: 1 }]),
      "a1\nb2\n\nd4",
    );
  });
});

describe("numberArticleLines", () => {
  it("stops before the character limit", () => {
    assert.deepEqual(numberArticleLines(splitArticleLines("aaaa\nbbbb\ncccc"), 16), {
      text: "1| aaaa\n2| bbbb",
      lineCount: 2,
    });
  });
});

describe("runNewsContentCleanerWith", () => {
  function deps(selection: unknown) {
    const store = new Map<string, unknown>();
    let calls = 0;
    return {
      calls: () => calls,
      value: {
        generate: (async () => {
          calls += 1;
          return selection;
        }) as never,
        cache: {
          get: async (key: string) => store.get(key),
          set: async (key: string, _tool: string, value: unknown) => void store.set(key, value),
        },
      },
    };
  }

  it("copies the kept lines and reuses the result for the same page", async () => {
    const fake = deps({ isValidArticle: true, keep: [{ start: 2, end: 3 }, { start: 6, end: 8 }] });
    const first = await runNewsContentCleanerWith({ content: PAGE }, fake.value);
    const second = await runNewsContentCleanerWith({ content: PAGE }, fake.value);
    assert.equal(
      first.cleanedContent,
      "# Repo rate rises to 6%\n\nThe RBI raised rates by **50 bps**.\n\n| City | Rate |\n| --- | --- |\n| Delhi | 6% |",
    );
    assert.deepEqual(second, first);
    assert.equal(fake.calls(), 1);
  });

  it("rejects a page with nothing to keep, and still works when the cache fails", async () => {
    const fake = deps({ isValidArticle: true, keep: [] });
    fake.value.cache.get = async () => {
      throw new Error("db down");
    };
    const result = await runNewsContentCleanerWith({ content: PAGE }, fake.value);
    assert.equal(result.isValidArticle, false);
    assert.equal(result.cleanedContent, "");
  });
});
