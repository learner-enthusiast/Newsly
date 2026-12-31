import { NextResponse } from "next/server";
import { isUpstoxConfigured } from "@/clients/upstoxClient";
import { requireAuthenticatedUser } from "@/lib/auth";
import { istDateKey } from "@/lib/usage/istTime";
import { getWatchlistCalendar } from "@/services/watchlist/companyAlerts";

/** Dividends, splits, bonus and rights issues coming up for the followed stocks. */
export async function GET() {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const events = isUpstoxConfigured()
    ? await getWatchlistCalendar(user.id, istDateKey(new Date()))
    : [];
  return NextResponse.json({ events });
}
