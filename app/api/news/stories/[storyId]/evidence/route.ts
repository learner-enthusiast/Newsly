import { NextResponse } from "next/server";
import { inngest } from "@/clients/inngestClient";
import { storyReadyEvents } from "@/inngest/storyReadyPipeline";
import { requireAuthenticatedUser } from "@/lib/auth";
import { PostgresRateLimiter } from "@/lib/api/v1/rateLimit";
import { getStoryEvidence } from "@/services/evidence/storyEvidence";

const CHECKS_PER_MINUTE = 3;
const rateLimiter = new PostgresRateLimiter();

type RouteContext = {
  params: Promise<{ storyId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { storyId } = await context.params;
  const evidence = await getStoryEvidence(storyId, user.id);
  return evidence
    ? NextResponse.json(evidence)
    : NextResponse.json({ error: "Not found" }, { status: 404 });
}

/** Starts a source check, for stories written before checks existed or edited since. */
export async function POST(_request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { storyId } = await context.params;
  const evidence = await getStoryEvidence(storyId, user.id);
  if (!evidence) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (evidence.claims.length > 0 || !evidence.canCheck) {
    return NextResponse.json({ started: false });
  }
  const limit = await rateLimiter.consume(`evidence:${user.id}`, CHECKS_PER_MINUTE);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many checks. Try again in a minute." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  await inngest.send(storyReadyEvents([storyId]));
  return NextResponse.json({ started: true }, { status: 202 });
}
