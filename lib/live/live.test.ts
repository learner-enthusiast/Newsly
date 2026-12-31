import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { publishLive, subscribeLive } from "./liveBus";
import { createLiveStream } from "./liveStream";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function read(stream: ReadableStream<Uint8Array>) {
  const out = { text: "", done: false };
  void (async () => {
    const decoder = new TextDecoder();
    for await (const chunk of stream as unknown as AsyncIterable<Uint8Array>) {
      out.text += decoder.decode(chunk);
    }
    out.done = true;
  })();
  return out;
}

const changes = (text: string) => text.split("event: change").length - 1;

describe("live updates", () => {
  it("only reaches listeners of the same job, until they unsubscribe", () => {
    let hits = 0;
    const off = subscribeLive("news", "a", () => (hits += 1));
    publishLive("news", "a");
    publishLive("news", "b");
    publishLive("chat", "a");
    off();
    publishLive("news", "a");
    assert.equal(hits, 1);
  });

  it("sends published changes and stops cleanly on disconnect", async () => {
    const abort = new AbortController();
    const out = read(
      createLiveStream({
        signal: abort.signal,
        fingerprint: async () => "same",
        subscribe: (listener) => subscribeLive("news", "s1", listener),
      }),
    );
    await wait(10);
    assert.match(out.text, /event: ready/);
    publishLive("news", "s1");
    await wait(10);
    assert.equal(changes(out.text), 1);
    abort.abort();
    await wait(10);
    assert.equal(out.done, true);
    publishLive("news", "s1");
  });

  it("notices a change made by another server, and ends when the job is gone", async () => {
    let state: string | null = "1";
    const out = read(
      createLiveStream({
        signal: new AbortController().signal,
        fingerprint: async () => state,
        subscribe: () => () => {},
        checkMs: 5,
      }),
    );
    await wait(30);
    assert.equal(changes(out.text), 0);
    state = "2";
    await wait(30);
    assert.equal(changes(out.text), 1);
    state = null;
    await wait(30);
    assert.equal(out.done, true);
  });
});
