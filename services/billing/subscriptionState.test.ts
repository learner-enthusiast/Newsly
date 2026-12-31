import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, it } from "node:test";
import { verifySubscriptionSignature } from "./razorpaySignature";
import { nextSubscriptionState } from "./subscriptionState";

const active = { id: "sub_1", status: "active", current_start: 1_700_000_000, current_end: 1_702_592_000 };
const saved = { providerSubscriptionId: "sub_1", cancelAtPeriodEnd: false };

describe("nextSubscriptionState", () => {
  it("grants the period Razorpay reports as paid", () => {
    const next = nextSubscriptionState(active, null);
    assert.ok(next?.plan);
    assert.equal(next.currentPeriodEnd.getTime(), 1_702_592_000_000);
    assert.equal(next.cancelAtPeriodEnd, false);
  });

  it("keeps a scheduled cancellation, but not one from an earlier subscription", () => {
    const cancelled = { ...saved, cancelAtPeriodEnd: true };
    assert.equal(nextSubscriptionState(active, cancelled)?.cancelAtPeriodEnd, true);
    assert.equal(nextSubscriptionState({ ...active, id: "sub_2" }, cancelled)?.cancelAtPeriodEnd, false);
  });

  it("does not grant or move the paid date for unpaid or ended states", () => {
    assert.equal(nextSubscriptionState({ ...active, status: "authenticated" }, null), null);
    assert.deepEqual(nextSubscriptionState({ ...active, status: "pending" }, saved), { status: "PAST_DUE" });
    assert.deepEqual(nextSubscriptionState({ ...active, status: "cancelled" }, saved), {
      status: "CANCELLED",
      cancelAtPeriodEnd: true,
    });
  });

  it("ignores the end of a subscription that was replaced", () => {
    assert.equal(nextSubscriptionState({ ...active, id: "sub_old", status: "cancelled" }, saved), null);
  });
});

describe("verifySubscriptionSignature", () => {
  it("signs payment id first", () => {
    const sign = (text: string) => createHmac("sha256", "s").update(text).digest("hex");
    const input = { subscriptionId: "sub_1", paymentId: "pay_1", keySecret: "s" };
    assert.equal(verifySubscriptionSignature({ ...input, signature: sign("pay_1|sub_1") }), true);
    assert.equal(verifySubscriptionSignature({ ...input, signature: sign("sub_1|pay_1") }), false);
  });
});
