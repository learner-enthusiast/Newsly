import { chatHistoryMessageSchema, type ChatHistoryMessage } from "@/Agents/chat/chatModel";
import { CHAT_ASSISTANT_PROGRESS_PLACEHOLDER } from "@/services/chat/chatAssistantProgress";

const RECALL_LIMIT = 4;
const RECALL_MIN_SIMILARITY = 0.3;
/** Enough of an old answer to use it, without crowding out new research. */
const RECALL_MAX_CHARS = 1_500;

type RecallDeps = {
  search: (input: {
    chatSessionId: string;
    query: string;
    limit: number;
    minSimilarity: number;
  }) => Promise<Array<{ id: string }>>;
  load: (
    chatSessionId: string,
    ids: string[],
  ) => Promise<Array<{ id: string; role: string; content: string }>>;
};

const defaultDeps: RecallDeps = {
  search: async (input) =>
    (await import("@/repositories/chatMessageEmbedding")).searchSimilarChatMessageIds(input),
  load: async (chatSessionId, ids) =>
    (await import("@/repositories/chatMessage")).listChatMessagesByIds(chatSessionId, ids),
};

/**
 * Older messages related to the question, oldest first. `excludeIds` are the
 * ones the model already sees as recent history. Never throws: an answer
 * without memory is better than no answer.
 */
export async function recallEarlierMessages(
  input: { chatSessionId: string; query: string; excludeIds: string[] },
  deps: RecallDeps = defaultDeps,
): Promise<ChatHistoryMessage[]> {
  try {
    const exclude = new Set(input.excludeIds);
    const matches = await deps.search({
      chatSessionId: input.chatSessionId,
      query: input.query,
      // Recent messages often match best; ask for enough to look past them.
      limit: RECALL_LIMIT + exclude.size,
      minSimilarity: RECALL_MIN_SIMILARITY,
    });
    const ids = matches
      .map((match) => match.id)
      .filter((id) => !exclude.has(id))
      .slice(0, RECALL_LIMIT);
    if (ids.length === 0) {
      return [];
    }
    const rows = await deps.load(input.chatSessionId, ids);
    return rows
      .filter((row) => row.content !== CHAT_ASSISTANT_PROGRESS_PLACEHOLDER)
      .map((row) =>
        chatHistoryMessageSchema.parse({
          role: row.role,
          content: row.content.slice(0, RECALL_MAX_CHARS),
        }),
      );
  } catch (error) {
    console.warn("[chat-memory] recall failed", error);
    return [];
  }
}
