import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkAndEnhance } from "@/Agents/chat/smallDeterminerAgent";
import { partialJsonStringField } from "@/lib/partialJsonString";
import { hasReplyDraft, CHAT_ASSISTANT_PROGRESS_PLACEHOLDER } from "@/services/chat/chatAssistantProgress";
import { createReplyDraftWriter } from "@/services/chat/chatReplyDraft";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("partialJsonStringField", () => {
  it("reads every prefix of a streamed reply without broken characters", () => {
    const markdown = '## "Rates" \\ up\n₹5 lakh 📈 done';
    const json = JSON.stringify({ markdown }).replace("📈", "\\ud83d\\udcc8");
    let previous = "";
    for (let length = 0; length <= json.length; length += 1) {
      const text = partialJsonStringField(json.slice(0, length), "markdown");
      if (text === null) continue;
      assert.ok(markdown.startsWith(text), JSON.stringify(text));
      assert.ok(text.length >= previous.length);
      previous = text;
    }
    assert.equal(previous, markdown);
  });
});

describe("createReplyDraftWriter", () => {
  it("saves the newest text, one save at a time, and nothing after stop", async () => {
    const saves: string[] = [];
    let active = 0;
    const writer = createReplyDraftWriter(async (text) => {
      active += 1;
      assert.equal(active, 1);
      await sleep(10);
      saves.push(text);
      active -= 1;
    }, 5);
    for (const text of ["a", "ab", "abc"]) writer.push(text);
    await sleep(40);
    writer.push("abcd");
    await writer.stop();
    writer.push("late");
    await sleep(30);
    assert.deepEqual(saves, ["abc"]);
  });

  it("keeps going when a save fails", async () => {
    const seen: string[] = [];
    const writer = createReplyDraftWriter(async (text) => {
      seen.push(text);
      throw new Error("db down");
    }, 2);
    writer.push("a");
    await sleep(15);
    writer.push("b");
    await sleep(15);
    await writer.stop();
    assert.deepEqual(seen, ["a", "b"]);
  });
});

describe("hasReplyDraft", () => {
  it("is true only while the reply is unfinished", () => {
    assert.equal(hasReplyDraft([{ content: CHAT_ASSISTANT_PROGRESS_PLACEHOLDER, draftContent: "Hi" }]), true);
    assert.equal(hasReplyDraft([{ content: CHAT_ASSISTANT_PROGRESS_PLACEHOLDER, draftContent: null }]), false);
    assert.equal(hasReplyDraft([{ content: "Final", draftContent: "Hi" }]), false);
  });
});

describe("checkAndEnhance", () => {
  it("runs both at once", async () => {
    const started = Date.now();
    const result = await checkAndEnhance(
      () => sleep(60).then(() => "ok"),
      () => sleep(60).then(() => "better query"),
    );
    assert.deepEqual(result, { guardrail: "ok", researchPrompt: "better query" });
    assert.ok(Date.now() - started < 110);
  });

  it("reports the block, not the rewrite error, and cancels the rewrite", async () => {
    let cancelled = false;
    await assert.rejects(
      checkAndEnhance(
        () => sleep(10).then(() => Promise.reject(new Error("blocked"))),
        (signal) => {
          signal.addEventListener("abort", () => (cancelled = true));
          return Promise.reject(new Error("rewrite failed"));
        },
      ),
      /blocked/,
    );
    assert.equal(cancelled, true);
  });
});
