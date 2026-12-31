import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth";
import { LIVE_KINDS, subscribeLive, type LiveKind } from "@/lib/live/liveBus";
import { createLiveStream } from "@/lib/live/liveStream";
import { liveFingerprint } from "@/services/live/liveFingerprint";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ kind: string; id: string }>;
};

function isLiveKind(kind: string): kind is LiveKind {
  return (LIVE_KINDS as readonly string[]).includes(kind);
}

/** Server-sent events for one running job the signed-in user owns. */
export async function GET(request: Request, context: RouteContext) {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { kind, id } = await context.params;
  if (!isLiveKind(kind) || (await liveFingerprint(kind, id, user.id)) === null) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const stream = createLiveStream({
    signal: request.signal,
    fingerprint: () => liveFingerprint(kind, id, user.id),
    subscribe: (listener) => subscribeLive(kind, id, listener),
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
