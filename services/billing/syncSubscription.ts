import { prisma } from "@/db";
import { invalidateUserPlan } from "@/lib/billing/plan";
import { getRazorpayClient } from "@/services/billing/razorpayClient";
import { nextSubscriptionState } from "@/services/billing/subscriptionState";

/**
 * Reads the subscription from Razorpay and saves what it means for the user's plan.
 * Always asks Razorpay instead of trusting an event, so repeated or late events are safe.
 */
export async function syncRazorpaySubscription(
  subscriptionId: string,
): Promise<{ userId: string; active: boolean } | null> {
  const remote = await getRazorpayClient().subscriptions.fetch(subscriptionId);
  // Set by our server when it created the subscription.
  const userId = remote.notes?.newslyUserId;
  if (typeof userId !== "string") {
    return null;
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      subscription: { select: { providerSubscriptionId: true, cancelAtPeriodEnd: true } },
    },
  });
  if (!user) {
    console.error("[billing] subscription for an unknown user", subscriptionId);
    return null;
  }

  const next = nextSubscriptionState(remote, user.subscription);
  if (next?.plan) {
    await prisma.$transaction([
      prisma.subscription.upsert({
        where: { userId },
        create: { userId, ...next },
        update: next,
      }),
      prisma.user.update({ where: { id: userId }, data: { plan: "PRO" } }),
    ]);
  } else if (next) {
    await prisma.subscription.update({ where: { userId }, data: next });
  }
  invalidateUserPlan(userId);
  return { userId, active: remote.status === "active" };
}
