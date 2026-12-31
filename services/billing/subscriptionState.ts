import type { Subscription } from "@/db/generated/client";

/** The parts of a Razorpay subscription that decide access. Times are Unix seconds. */
export type RemoteSubscription = {
  id: string;
  status: string;
  current_start?: number | null;
  current_end?: number | null;
};

type Saved = Pick<Subscription, "providerSubscriptionId" | "cancelAtPeriodEnd">;

/**
 * What to save for a subscription as Razorpay reports it now, or null for no change.
 * Only an active (paid) period grants or extends access. A failed or ended one keeps
 * the date already paid for, and never touches a row that belongs to another purchase.
 */
export function nextSubscriptionState(remote: RemoteSubscription, saved: Saved | null) {
  const sameSubscription = saved?.providerSubscriptionId === remote.id;
  if (remote.status === "active" && remote.current_start && remote.current_end) {
    return {
      plan: "PRO" as const,
      status: "ACTIVE" as const,
      provider: "razorpay",
      providerSubscriptionId: remote.id,
      currentPeriodStart: new Date(remote.current_start * 1000),
      currentPeriodEnd: new Date(remote.current_end * 1000),
      cancelAtPeriodEnd: sameSubscription && saved.cancelAtPeriodEnd,
    };
  }
  if (!sameSubscription) {
    return null;
  }
  if (remote.status === "pending" || remote.status === "halted") {
    return { status: "PAST_DUE" as const };
  }
  if (["cancelled", "completed", "expired"].includes(remote.status)) {
    return { status: "CANCELLED" as const, cancelAtPeriodEnd: true };
  }
  return null;
}
