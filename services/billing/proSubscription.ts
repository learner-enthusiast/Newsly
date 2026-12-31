import { prisma } from "@/db";
import { getBillingProduct, recurringPlanId } from "@/services/billing/pricing";
import { getRazorpayClient } from "@/services/billing/razorpayClient";
import { getRazorpayServerConfig } from "@/services/billing/razorpayConfig";
import { syncRazorpaySubscription } from "@/services/billing/syncSubscription";
import { isProSubscriberPlan, reconcileExpiredProSubscription } from "@/services/billing/userPlan";

/** Razorpay needs an end: ten years of monthly charges. */
const MONTHLY_CHARGES = 120;
const ENDED = new Set(["cancelled", "completed", "expired"]);

/** Refuses to sell at a price other than the one shown on the pricing page. */
async function assertPlanMatchesPrice(planId: string) {
  const product = getBillingProduct("PRO_MONTHLY");
  const plan = await getRazorpayClient().plans.fetch(planId);
  if (
    Number(plan.item.amount) !== product.amountPaise ||
    plan.item.currency !== product.currency ||
    plan.period !== "monthly" ||
    plan.interval !== 1
  ) {
    throw new Error("RAZORPAY_PLAN_ID does not match the monthly price in BILLING_PRO_MONTHLY_PAISE");
  }
}

/** Stops all further charges now. Does nothing if the subscription has already ended. */
async function endSubscription(subscriptionId: string) {
  const { subscriptions } = getRazorpayClient();
  const { status } = await subscriptions.fetch(subscriptionId);
  if (!ENDED.has(status)) {
    await subscriptions.cancel(subscriptionId);
  }
}

export async function createProSubscription(userId: string) {
  const planId = recurringPlanId();
  if (!planId) {
    throw new Error("RAZORPAY_PLAN_ID is not set");
  }
  await reconcileExpiredProSubscription(userId);
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      plan: true,
      email: true,
      firstName: true,
      lastName: true,
      subscription: { select: { currentPeriodEnd: true, providerSubscriptionId: true } },
    },
  });
  if (isProSubscriberPlan(user.plan, user.subscription?.currentPeriodEnd ?? null)) {
    throw new Error("already_pro");
  }
  await assertPlanMatchesPrice(planId);
  // A lapsed subscription could still be retried, which would charge the user twice.
  if (user.subscription?.providerSubscriptionId) {
    await endSubscription(user.subscription.providerSubscriptionId);
  }

  const subscription = await getRazorpayClient().subscriptions.create({
    plan_id: planId,
    total_count: MONTHLY_CHARGES,
    customer_notify: 1,
    notes: { newslyUserId: userId, productId: "PRO_MONTHLY" },
  });
  return {
    subscriptionId: subscription.id,
    keyId: getRazorpayServerConfig().publicKeyId,
    prefill: {
      email: user.email,
      name: [user.firstName, user.lastName].filter(Boolean).join(" ") || undefined,
    },
  };
}

export type ProRenewal = { endsAt: string; renews: boolean };

/** When paid access ends or renews. Null for a user without a dated Pro period. */
export async function getProRenewal(userId: string): Promise<ProRenewal | null> {
  const row = await prisma.subscription.findUnique({ where: { userId } });
  if (!row?.currentPeriodEnd || row.plan !== "PRO") {
    return null;
  }
  return {
    endsAt: row.currentPeriodEnd.toISOString(),
    renews:
      row.providerSubscriptionId != null && !row.cancelAtPeriodEnd && row.status !== "CANCELLED",
  };
}

/** Stops renewal. Access stays until the end of the paid period. */
export async function cancelProRenewal(userId: string): Promise<ProRenewal | null> {
  const row = await prisma.subscription.findUnique({ where: { userId } });
  if (!row?.providerSubscriptionId) {
    return null;
  }
  const { subscriptions } = getRazorpayClient();
  const { status } = await subscriptions.fetch(row.providerSubscriptionId);
  // Razorpay only schedules a cancellation for an active subscription.
  if (status === "active" && !row.cancelAtPeriodEnd) {
    await subscriptions.cancel(row.providerSubscriptionId, true);
  } else if (status !== "active" && !ENDED.has(status)) {
    await subscriptions.cancel(row.providerSubscriptionId);
  }
  await prisma.subscription.update({ where: { userId }, data: { cancelAtPeriodEnd: true } });
  await syncRazorpaySubscription(row.providerSubscriptionId);
  return getProRenewal(userId);
}

/** Call before deleting an account, so that nobody is charged for one that is gone. */
export async function endSubscriptionOf(clerkId: string) {
  const row = await prisma.subscription.findFirst({
    where: { user: { clerkId }, providerSubscriptionId: { not: null } },
    select: { providerSubscriptionId: true },
  });
  if (row?.providerSubscriptionId) {
    await endSubscription(row.providerSubscriptionId);
  }
}
