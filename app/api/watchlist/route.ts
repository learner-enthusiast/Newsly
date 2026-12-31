import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth";
import { followInstrument, getWatchlist } from "@/services/watchlist/watchlistService";
import { MAX_WATCHLIST_ITEMS } from "@/services/watchlist/watchlistTypes";

const bodySchema = z.object({ instrumentKey: z.string().trim().min(1).max(100) });

/** Follows a stock and returns the updated list. */
export async function POST(request: Request) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a stock from the list." }, { status: 400 });
  }
  const result = await followInstrument(user.id, parsed.data.instrumentKey);
  if (result === "unknown") {
    return NextResponse.json({ error: "Choose a stock from the list." }, { status: 404 });
  }
  if (result === "full") {
    return NextResponse.json(
      { error: `A watchlist holds up to ${MAX_WATCHLIST_ITEMS} stocks. Remove one first.` },
      { status: 409 },
    );
  }
  return NextResponse.json({ entries: await getWatchlist(user.id) }, { status: 201 });
}
