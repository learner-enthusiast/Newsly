import { auth, currentUser } from "@clerk/nextjs/server";
import {
  isProExpiredPastGrace,
  reconcileExpiredProSubscription,
} from "@/services/billing/userPlan";
import {
  getUserWithSubscription,
  isUserSyncedWithClerk,
  upsertUserFromClerk,
} from "@/repositories/user";

export async function getAuthenticatedUser() {
  const { userId } = await auth();

  if (!userId) {
    return null;
  }

  const clerkUser = await currentUser();

  if (!clerkUser) {
    return null;
  }

  // One read in the usual case; writes only when something changed.
  const saved = await getUserWithSubscription(userId);
  const synced = saved != null && isUserSyncedWithClerk(saved, clerkUser);
  const expired =
    saved?.plan === "PRO" &&
    isProExpiredPastGrace(saved.subscription?.currentPeriodEnd ?? null);
  if (synced && !expired) {
    return saved;
  }

  const user = await upsertUserFromClerk(clerkUser);
  await reconcileExpiredProSubscription(user.id);
  return getUserWithSubscription(userId);
}

export async function requireAuthenticatedUser() {
  const user = await getAuthenticatedUser();

  if (!user) {
    return null;
  }

  return user;
}
