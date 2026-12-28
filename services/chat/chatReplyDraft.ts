/** Saves a chat reply while it is being written, so the UI can show it early. */

const DRAFT_SAVE_INTERVAL_MS = 700;

export type ReplyDraftWriter = {
  push: (text: string) => void;
  /** Stops further saves and waits for one already running. */
  stop: () => Promise<void>;
};

/** One save at a time, always the newest text; a failed save never fails the reply. */
export function createReplyDraftWriter(
  save: (text: string) => Promise<unknown>,
  intervalMs = DRAFT_SAVE_INTERVAL_MS,
): ReplyDraftWriter {
  let latest = "";
  let saved = "";
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<void> = Promise.resolve();

  function schedule() {
    if (stopped || timer || latest === saved) {
      return;
    }
    timer = setTimeout(() => {
      const text = latest;
      running = save(text)
        .then(() => undefined)
        .catch((error: unknown) => {
          console.warn("[chat-draft] could not save draft", error);
        })
        .finally(() => {
          saved = text;
          timer = undefined;
          schedule();
        });
    }, intervalMs);
  }

  return {
    push(text) {
      latest = text;
      schedule();
    },
    async stop() {
      stopped = true;
      clearTimeout(timer);
      await running;
    },
  };
}
