import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { PostgresRateLimiter } from "@/lib/api/v1/rateLimit";
import { requireAuthenticatedUser } from "@/lib/auth";
import { withUserProviderUsage } from "@/lib/usage/requestUsage";
import { searchEverything } from "@/services/search/searchService";

const SEARCHES_PER_MINUTE = 30;
const rateLimiter = new PostgresRateLimiter();

const querySchema = z.string().trim().min(2).max(200);

/** The proxy appends the address it saw, so only the last entry can be trusted. */
function clientAddress(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
}

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(request.nextUrl.searchParams.get("q") ?? "");
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Search for 2 to 200 characters." },
      { status: 400 },
    );
  }
  const user = await requireAuthenticatedUser();
  const limit = await rateLimiter.consume(
    user ? `search:${user.id}` : `search-guest:${clientAddress(request)}`,
    SEARCHES_PER_MINUTE,
  );
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many searches. Try again in a minute." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  const search = () => searchEverything(parsed.data, user?.id ?? null);
  const hits = user
    ? await withUserProviderUsage({ userId: user.id, workflow: "search" }, search)
    : await search();
  return NextResponse.json({ hits });
}
