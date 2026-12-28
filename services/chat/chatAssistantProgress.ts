/** In-flight agent row created at the start of `message-chat-research-pipeline`. */
export const CHAT_ASSISTANT_PROGRESS_PLACEHOLDER = "Research in progress…";

export function isChatAssistantProgressPlaceholder(content: string): boolean {
  return content.trim() === CHAT_ASSISTANT_PROGRESS_PLACEHOLDER;
}

/** The assistant is writing its answer and part of it can already be shown. */
export function hasReplyDraft(
  messages: ReadonlyArray<{ content: string; draftContent?: string | null }>,
): boolean {
  return messages.some(
    (message) =>
      Boolean(message.draftContent) &&
      isChatAssistantProgressPlaceholder(message.content),
  );
}

export function isCompletedAssistantReplyContent(content: string): boolean {
  return !isChatAssistantProgressPlaceholder(content);
}
