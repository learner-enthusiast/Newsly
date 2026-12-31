/** Server-sent events that say "something changed"; the page then refetches. */

export const LIVE_CHECK_MS = 3_000;
const HEARTBEAT_MS = 15_000;
/** Longer than any pipeline step; the browser reconnects if the job is still running. */
const MAX_AGE_MS = 15 * 60_000;

type LiveStreamOptions = {
  signal: AbortSignal;
  /** Text that differs whenever the page would look different; null when the job is gone. */
  fingerprint: () => Promise<string | null>;
  subscribe: (listener: () => void) => () => void;
  checkMs?: number;
};

export function createLiveStream(options: LiveStreamOptions): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let stop = () => {};

  return new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      let last: string | null | undefined;
      let checking = false;
      const send = (text: string) => {
        if (!closed) {
          controller.enqueue(encoder.encode(text));
        }
      };

      const check = async () => {
        if (closed || checking) {
          return;
        }
        checking = true;
        try {
          const next = await options.fingerprint();
          if (next === null) {
            stop();
          } else if (last !== undefined && next !== last) {
            send("event: change\ndata: 1\n\n");
          }
          last = next;
        } catch (error) {
          console.warn("[live] check failed", error);
        } finally {
          checking = false;
        }
      };

      const unsubscribe = options.subscribe(() => send("event: change\ndata: 1\n\n"));
      const checks = setInterval(() => void check(), options.checkMs ?? LIVE_CHECK_MS);
      const heartbeat = setInterval(() => send(": ping\n\n"), HEARTBEAT_MS);
      const expiry = setTimeout(() => stop(), MAX_AGE_MS);

      stop = () => {
        if (closed) {
          return;
        }
        closed = true;
        unsubscribe();
        clearInterval(checks);
        clearInterval(heartbeat);
        clearTimeout(expiry);
        options.signal.removeEventListener("abort", stop);
        controller.close();
      };
      options.signal.addEventListener("abort", stop);
      if (options.signal.aborted) {
        stop();
        return;
      }

      send("retry: 3000\nevent: ready\ndata: 1\n\n");
      void check();
    },
    cancel() {
      stop();
    },
  });
}
