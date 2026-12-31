import { NextResponse } from "next/server";
import { PostgresRateLimiter } from "@/lib/api/v1/rateLimit";
import { requireAuthenticatedUser } from "@/lib/auth";
import { writeTodaysBrief } from "@/services/brief/dailyBrief";

const REQUESTS_PER_MINUTE = 4;
const rateLimiter = new PostgresRateLimiter();

/** Returns today's brief, writing it on the first request of the day. */
export async function POST() {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limit = await rateLimiter.consume(`brief:${user.id}`, REQUESTS_PER_MINUTE);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Try again in a minute." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  try {
    const brief = await writeTodaysBrief(user.id);
    return brief
      ? NextResponse.json({ lines: brief.lines })
      : NextResponse.json({ error: "No new stories in the last three days." }, { status: 404 });
  } catch (error) {
    console.error("[brief] failed", error);
    return NextResponse.json({ error: "Could not write your brief. Try again." }, { status: 502 });
  }
}
