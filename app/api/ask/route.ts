import { NextResponse } from "next/server";
import { z } from "zod";
import { runStockResearchGuardrails } from "@/Agents/chat/guardrails";
import { PostgresRateLimiter } from "@/lib/api/v1/rateLimit";
import { requireAuthenticatedUser } from "@/lib/auth";
import { withUserProviderUsage } from "@/lib/usage/requestUsage";
import { askYourLibrary } from "@/services/search/searchService";

const QUESTIONS_PER_MINUTE = 6;
const rateLimiter = new PostgresRateLimiter();

const bodySchema = z.object({ question: z.string().trim().min(3).max(500) });

export async function POST(request: Request) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Ask a question of 3 to 500 characters." },
      { status: 400 },
    );
  }
  const limit = await rateLimiter.consume(`ask:${user.id}`, QUESTIONS_PER_MINUTE);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many questions. Try again in a minute." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  try {
    return await withUserProviderUsage({ userId: user.id, workflow: "ask" }, async () => {
      const guardrail = await runStockResearchGuardrails({
        userPrompt: parsed.data.question,
        abortSignal: AbortSignal.timeout(15_000),
      });
      if (!guardrail.allowed) {
        return NextResponse.json({ error: guardrail.userMessage }, { status: 422 });
      }
      const result = await askYourLibrary(parsed.data.question, user.id);
      return result
        ? NextResponse.json(result)
        : NextResponse.json(
            { error: "Nothing in your stories, chats or reports answers that yet." },
            { status: 404 },
          );
    });
  } catch (error) {
    console.error("[ask] failed", error);
    return NextResponse.json(
      { error: "Could not answer right now. Try again." },
      { status: 502 },
    );
  }
}
