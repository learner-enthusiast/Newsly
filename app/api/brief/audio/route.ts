import { NextResponse } from "next/server";
import { PostgresRateLimiter } from "@/lib/api/v1/rateLimit";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getTodaysBriefAudio } from "@/services/brief/dailyBrief";

const REQUESTS_PER_MINUTE = 6;
const rateLimiter = new PostgresRateLimiter();

export async function GET() {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limit = await rateLimiter.consume(`brief-audio:${user.id}`, REQUESTS_PER_MINUTE);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Try again in a minute." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  try {
    const audio = await getTodaysBriefAudio(user.id);
    return audio
      ? new NextResponse(audio, {
          headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, no-store" },
        })
      : NextResponse.json({ error: "Write today's brief first." }, { status: 404 });
  } catch (error) {
    console.error("[brief] audio failed", error);
    return NextResponse.json({ error: "Could not record your brief. Try again." }, { status: 502 });
  }
}
