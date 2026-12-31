import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth";
import { removeWatchlistItem, setWatchlistThreshold } from "@/repositories/watchlist";
import { thresholdSchema } from "@/services/watchlist/watchlistTypes";

const idSchema = z.uuid();
const bodySchema = z.object({ thresholdPercent: thresholdSchema });

type RouteContext = {
  params: Promise<{ itemId: string }>;
};

const notFound = () => NextResponse.json({ error: "Not found" }, { status: 404 });

export async function PATCH(request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = idSchema.safeParse((await context.params).itemId);
  if (!id.success) {
    return notFound();
  }
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: "Choose a move of 0.5% to 50%." }, { status: 400 });
  }
  return (await setWatchlistThreshold(user.id, id.data, body.data.thresholdPercent))
    ? NextResponse.json({ ok: true })
    : notFound();
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = idSchema.safeParse((await context.params).itemId);
  return id.success && (await removeWatchlistItem(user.id, id.data))
    ? NextResponse.json({ ok: true })
    : notFound();
}
