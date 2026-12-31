import { z } from "zod";
import { prisma } from "@/db";
import type { LiveKind } from "@/lib/live/liveBus";

type Row = { fingerprint: string };

/**
 * A short text that changes whenever the job's page would. Null when the job
 * does not exist or belongs to someone else, so this is also the access check.
 */
export async function liveFingerprint(
  kind: LiveKind,
  id: string,
  userId: string,
): Promise<string | null> {
  if (kind !== "research" && !z.uuid().safeParse(id).success) {
    return null;
  }
  const rows = await query(kind, id, userId);
  return rows[0]?.fingerprint ?? null;
}

function query(kind: LiveKind, id: string, userId: string): Promise<Row[]> {
  switch (kind) {
    case "news":
      return prisma.$queryRaw<Row[]>`
        SELECT concat_ws(':', status, is_rerunning, cardinality(loading_logs), completed_at) AS fingerprint
        FROM news_requests WHERE id = ${id}::uuid AND user_id = ${userId}`;
    case "story":
      return prisma.$queryRaw<Row[]>`
        SELECT concat_ws(':', updated_at, cardinality(loading_logs), generation_error IS NULL) AS fingerprint
        FROM news_stories WHERE id = ${id}::uuid AND owner_id = ${userId}`;
    case "research":
      return prisma.$queryRaw<Row[]>`
        SELECT concat_ws(':', status, updated_at, cardinality(loading_logs)) AS fingerprint
        FROM stock_researches WHERE id = ${id} AND user_id = ${userId}`;
    case "chat":
      // The newest messages are the only ones a running job writes to.
      return prisma.$queryRaw<Row[]>`
        SELECT concat_ws(':', s.updated_at, (
          SELECT string_agg(concat_ws(',', m.id, length(m.content), length(m.draft_content), cardinality(m.loading_logs), m.is_rerunning), ';')
          FROM (
            SELECT * FROM chat_messages
            WHERE chat_session_id = s.id ORDER BY created_at DESC, id DESC LIMIT 3
          ) m
        ), (
          SELECT concat_ws(',', n.id, n.updated_at, cardinality(n.loading_logs))
          FROM news_stories n WHERE n.chat_session_id = s.id ORDER BY n.created_at DESC LIMIT 1
        )) AS fingerprint
        FROM chat_sessions s WHERE s.id = ${id}::uuid AND s.user_id = ${userId}`;
  }
}
