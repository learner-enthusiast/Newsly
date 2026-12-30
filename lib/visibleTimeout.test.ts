import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { setVisibleTimeout } from "@/lib/visibleTimeout";

class FakeDocument extends EventTarget {
  visibilityState = "visible";
}
let doc: FakeDocument;

function setVisibility(state: "visible" | "hidden") {
  doc.visibilityState = state;
  doc.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  doc = new FakeDocument();
  Object.assign(globalThis, { document: doc });
  mock.timers.enable({ apis: ["setTimeout"] });
});
afterEach(() => mock.timers.reset());

test("visible tab → runs after the delay", () => {
  const fn = mock.fn();
  setVisibleTimeout(fn, 100);
  mock.timers.tick(99);
  assert.equal(fn.mock.callCount(), 0);
  mock.timers.tick(1);
  assert.equal(fn.mock.callCount(), 1);
});

test("hidden tab → waits, then runs once when visible again", () => {
  const fn = mock.fn();
  setVisibleTimeout(fn, 100);
  setVisibility("hidden");
  mock.timers.tick(10_000);
  assert.equal(fn.mock.callCount(), 0);
  setVisibility("visible");
  setVisibility("hidden");
  setVisibility("visible");
  assert.equal(fn.mock.callCount(), 1);
});

test("cancel works before the delay and while hidden", () => {
  const fn = mock.fn();
  setVisibleTimeout(fn, 100)();
  const cancel = setVisibleTimeout(fn, 100);
  setVisibility("hidden");
  mock.timers.tick(200);
  cancel();
  setVisibility("visible");
  assert.equal(fn.mock.callCount(), 0);
});
