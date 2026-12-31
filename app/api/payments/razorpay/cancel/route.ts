import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth";
import { cancelProRenewal } from "@/services/billing/proSubscription";

/** Stops auto-renewal; Pro lasts until the end of the paid period. */
export async function POST() {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const renewal = await cancelProRenewal(user.id);
    return renewal
      ? NextResponse.json(renewal)
      : NextResponse.json({ error: "You have no renewing plan." }, { status: 404 });
  } catch (error) {
    console.error("[razorpay] cancel failed", error);
    return NextResponse.json(
      { error: "Could not cancel. You may still be charged, so try again." },
      { status: 502 },
    );
  }
}
