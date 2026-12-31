/**
 * Tells open live streams that a job changed. In-process only: the stream also
 * re-checks the database, so a job that runs on another server is still seen.
 */

export const LIVE_KINDS = ["news", "chat", "story", "research"] as const;
export type LiveKind = (typeof LIVE_KINDS)[number];

type Listener = () => void;

// On globalThis because Next bundles the pipeline route and the stream route separately.
const store = globalThis as typeof globalThis & {
  __newslyLive?: Map<string, Set<Listener>>;
};
const listeners = (store.__newslyLive ??= new Map<string, Set<Listener>>());

const topicOf = (kind: LiveKind, id: string) => `${kind}:${id}`;

export function publishLive(kind: LiveKind, id: string): void {
  for (const listener of listeners.get(topicOf(kind, id)) ?? []) {
    listener();
  }
}

/** Returns the unsubscribe function. */
export function subscribeLive(kind: LiveKind, id: string, listener: Listener): () => void {
  const topic = topicOf(kind, id);
  const set = listeners.get(topic) ?? new Set<Listener>();
  set.add(listener);
  listeners.set(topic, set);
  return () => {
    set.delete(listener);
    if (set.size === 0 && listeners.get(topic) === set) {
      listeners.delete(topic);
    }
  };
}
