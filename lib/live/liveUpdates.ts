import type { LiveKind } from "@/lib/live/liveBus";
import { setVisibleTimeout } from "@/lib/visibleTimeout";

/** Safety net while the stream is open; changes normally arrive through it. */
const CONNECTED_POLL_MS = 15_000;
/** Joins changes that arrive together into one refresh. */
const SETTLE_MS = 150;

export type LiveUpdates = {
  /** Run `callback` once: on the next change, or after `pollMs` if there is no stream. */
  next: (callback: () => void, pollMs: number) => void;
  /** Nothing is running: close the stream. A later `next` opens it again. */
  stop: () => void;
};

/**
 * Replaces a polling timer. While a job runs, the server says when to refresh;
 * without a working stream this behaves like the plain timer it replaces.
 */
export function createLiveUpdates(kind: LiveKind, id: string): LiveUpdates {
  let source: EventSource | null = null;
  let connected = false;
  let changed = false;
  let waiting: { callback: () => void; pollMs: number } | null = null;
  let cancelTimer: (() => void) | undefined;

  function arm() {
    cancelTimer?.();
    if (!waiting) {
      return;
    }
    const ms = changed ? SETTLE_MS : connected ? CONNECTED_POLL_MS : waiting.pollMs;
    cancelTimer = setVisibleTimeout(() => {
      const run = waiting?.callback;
      waiting = null;
      changed = false;
      run?.();
    }, ms);
  }

  function onChange() {
    if (!changed) {
      changed = true;
      arm();
    }
  }

  function open() {
    if (source || typeof EventSource === "undefined" || document.hidden) {
      return;
    }
    source = new EventSource(`/api/live/${kind}/${encodeURIComponent(id)}`);
    source.addEventListener("ready", () => {
      connected = true;
      // Something may have changed between the last refresh and this connection.
      onChange();
    });
    source.addEventListener("change", onChange);
    source.addEventListener("error", () => {
      connected = false;
      arm();
    });
  }

  function close() {
    source?.close();
    source = null;
    connected = false;
  }

  // A hidden tab holds no connection, so the database can go idle.
  function onVisibility() {
    if (document.hidden) {
      close();
    } else if (waiting) {
      open();
    }
  }

  return {
    next(callback, pollMs) {
      if (!waiting && !source) {
        document.addEventListener("visibilitychange", onVisibility);
      }
      waiting = { callback, pollMs };
      open();
      arm();
    },
    stop() {
      document.removeEventListener("visibilitychange", onVisibility);
      cancelTimer?.();
      waiting = null;
      changed = false;
      close();
    },
  };
}
