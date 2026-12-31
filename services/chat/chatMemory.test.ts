import assert from "node:assert/strict";
import { it } from "node:test";
import { recallEarlierMessages } from "./chatMemory";

const input = { chatSessionId: "s", query: "that ratio", excludeIds: ["recent"] };

it("recalls related older messages and skips the ones already in history", async () => {
  const messages = await recallEarlierMessages(input, {
    search: async () => [{ id: "recent" }, { id: "old" }],
    load: async (_session, ids) => {
      assert.deepEqual(ids, ["old"]);
      return [{ id: "old", role: "user", content: "x".repeat(5_000) }];
    },
  });
  assert.equal(messages.length, 1);
  assert.equal(messages[0]?.content.length, 1_500);
});

it("answers without memory when the search fails", async () => {
  const messages = await recallEarlierMessages(input, {
    search: async () => {
      throw new Error("no embeddings");
    },
    load: async () => [],
  });
  assert.deepEqual(messages, []);
});
