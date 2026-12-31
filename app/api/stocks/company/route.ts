import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { PostgresRateLimiter } from "@/lib/api/v1/rateLimit";
import { requireAuthenticatedUser } from "@/lib/auth";
import { withUserProviderUsage } from "@/lib/usage/requestUsage";
import { getInstrumentByKey } from "@/repositories/instrument";
import { getCompanySnapshot } from "@/services/stockData/companyData";

/** An uncached company costs one paid search. */
const COMPANIES_PER_MINUTE = 10;
const rateLimiter = new PostgresRateLimiter();
const keySchema = z.string().trim().min(1).max(100);

/** Facts, ratios, peers, owners and corporate actions of one listed company. */
export async function GET(request: NextRequest) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const key = keySchema.safeParse(request.nextUrl.searchParams.get("instrumentKey"));
  if (!key.success) {
    return NextResponse.json({ error: "Choose a stock." }, { status: 400 });
  }
  const limit = await rateLimiter.consume(`company:${user.id}`, COMPANIES_PER_MINUTE);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many companies at once. Try again in a minute." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  const instrument = await getInstrumentByKey(key.data);
  const company = instrument
    ? await withUserProviderUsage({ userId: user.id, workflow: "stock_company" }, () =>
        getCompanySnapshot(instrument),
      )
    : null;
  return company
    ? NextResponse.json({ company })
    : NextResponse.json({ error: "No company data for this one." }, { status: 404 });
}
