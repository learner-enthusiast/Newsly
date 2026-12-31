import { Prisma } from "@/db/generated/client";
import { prisma } from "@/db";
import type { SearchKind } from "@/services/search/searchTypes";

export type SearchRow = {
  kind: SearchKind;
  id: string;
  title: string;
  snippet: string;
  /** The text an answer may quote. */
  passage: string;
  date: Date;
  assetType: string | null;
};

const PASSAGE_CHARS = 3_000;
const MIN_SIMILARITY = 0.3;

/** Same rule as `publicNewsStoryWhere`, plus the viewer's own drafts. */
function visibleStory(userId: string | null) {
  return Prisma.sql`(
    (s.is_user_created = false AND r.status = 'success')
    OR (s.is_user_created = true AND s.publish_status = 'published')
    OR (s.is_user_created = true AND s.owner_id = ${userId})
  ) AND s.generation_error IS NULL AND s.slug NOT LIKE 'pending-%'`;
}

const storyColumns = Prisma.sql`
  'story' AS kind, s.id::text AS id, s.title,
  left(coalesce(nullif(s.description, ''), s.summary), 260) AS snippet,
  left(s.summary || E'\\n\\n' || s.content, ${PASSAGE_CHARS}) AS passage,
  coalesce(s.published_at, s.created_at) AS date, NULL AS "assetType"`;

const reportColumns = Prisma.sql`
  'report' AS kind, x.id, coalesce(x.company_name, x.query) AS title,
  left(regexp_replace(x.report_markdown, '[#*_>|]+', '', 'g'), 260) AS snippet,
  left(x.report_markdown, ${PASSAGE_CHARS}) AS passage,
  coalesce(x.completed_at, x.created_at) AS date, x.asset_type::text AS "assetType"`;

const chatColumns = Prisma.sql`
  'chat' AS kind, c.id::text AS id, coalesce(c.title, 'Chat') AS title,
  left(m.content, 260) AS snippet, left(m.content, ${PASSAGE_CHARS}) AS passage,
  m.created_at AS date, NULL AS "assetType"`;

const storyText = Prisma.sql`setweight(to_tsvector('english', s.title), 'A') || to_tsvector('english', s.summary || ' ' || s.content)`;
const reportText = Prisma.sql`setweight(to_tsvector('english', coalesce(x.company_name, '') || ' ' || coalesce(x.symbol, '') || ' ' || x.query), 'A') || to_tsvector('english', x.report_markdown)`;

type SearchInput = { userId: string | null; limit: number };

/** One ranked list per kind. `any` matches a single word, for whole questions. */
export async function searchByWords(
  input: SearchInput & { query: string; match: "all" | "any" },
): Promise<SearchRow[][]> {
  const { userId, limit } = input;
  const query =
    input.match === "all"
      ? Prisma.sql`(SELECT websearch_to_tsquery('english', ${input.query}) AS q)`
      : Prisma.sql`(SELECT replace(plainto_tsquery('english', ${input.query})::text, '&', '|')::tsquery AS q)`;

  const stories = prisma.$queryRaw<SearchRow[]>`
    SELECT ${storyColumns}
    FROM news_stories s LEFT JOIN news_requests r ON r.id = s.news_request_id
      CROSS JOIN ${query} terms
    WHERE ${visibleStory(userId)} AND (${storyText}) @@ q
    ORDER BY ts_rank_cd(${storyText}, q) DESC, s.created_at DESC LIMIT ${limit}`;
  if (!userId) {
    return [await stories];
  }
  return Promise.all([
    stories,
    prisma.$queryRaw<SearchRow[]>`
      SELECT ${reportColumns}
      FROM stock_researches x, ${query} terms
      WHERE x.user_id = ${userId} AND x.report_markdown IS NOT NULL AND (${reportText}) @@ q
      ORDER BY ts_rank_cd(${reportText}, q) DESC, x.created_at DESC LIMIT ${limit}`,
    prisma.$queryRaw<SearchRow[]>`
      SELECT * FROM (
        SELECT DISTINCT ON (c.id) ${chatColumns},
          ts_rank_cd(to_tsvector('english', coalesce(c.title, '') || ' ' || m.content), q) AS rank
        FROM chat_messages m JOIN chat_sessions c ON c.id = m.chat_session_id, ${query} terms
        WHERE c.user_id = ${userId}
          AND to_tsvector('english', coalesce(c.title, '') || ' ' || m.content) @@ q
        ORDER BY c.id, rank DESC
      ) best ORDER BY rank DESC LIMIT ${limit}`,
  ]);
}

/** One ranked list per kind, nearest meaning first. Signed-in users only. */
export async function searchByMeaning(
  input: { userId: string; limit: number; embedding: number[] },
): Promise<SearchRow[][]> {
  const { userId, limit } = input;
  const vector = Prisma.sql`${`[${input.embedding.join(",")}]`}::vector`;
  return Promise.all([
    prisma.$queryRaw<SearchRow[]>`
      SELECT ${storyColumns}
      FROM search_embeddings e JOIN news_stories s ON s.id = e.news_story_id
        LEFT JOIN news_requests r ON r.id = s.news_request_id
      WHERE ${visibleStory(userId)} AND 1 - (e.embedding <=> ${vector}) >= ${MIN_SIMILARITY}
      ORDER BY e.embedding <=> ${vector} LIMIT ${limit}`,
    prisma.$queryRaw<SearchRow[]>`
      SELECT ${reportColumns}
      FROM search_embeddings e JOIN stock_researches x ON x.id = e.stock_research_id
      WHERE x.user_id = ${userId} AND x.report_markdown IS NOT NULL
        AND 1 - (e.embedding <=> ${vector}) >= ${MIN_SIMILARITY}
      ORDER BY e.embedding <=> ${vector} LIMIT ${limit}`,
    prisma.$queryRaw<SearchRow[]>`
      SELECT * FROM (
        SELECT DISTINCT ON (c.id) ${chatColumns}, e.embedding <=> ${vector} AS distance
        FROM chat_message_embeddings e
          JOIN chat_messages m ON m.id = e.message_id
          JOIN chat_sessions c ON c.id = m.chat_session_id
        WHERE c.user_id = ${userId} AND 1 - (e.embedding <=> ${vector}) >= ${MIN_SIMILARITY}
        ORDER BY c.id, distance
      ) best ORDER BY distance LIMIT ${limit}`,
  ]);
}

type EmbeddingTarget = { newsStoryId: string } | { stockResearchId: string };

export async function getSearchEmbeddingHash(target: EmbeddingTarget): Promise<string | null> {
  const row = await prisma.searchEmbedding.findFirst({
    where: target,
    select: { contentHash: true },
  });
  return row?.contentHash ?? null;
}

export async function saveSearchEmbedding(
  target: EmbeddingTarget,
  contentHash: string,
  embedding: number[],
): Promise<void> {
  const vector = `[${embedding.join(",")}]`;
  if ("newsStoryId" in target) {
    await prisma.$executeRaw`
      INSERT INTO search_embeddings (id, news_story_id, content_hash, embedding)
      VALUES (gen_random_uuid(), ${target.newsStoryId}::uuid, ${contentHash}, ${vector}::vector)
      ON CONFLICT (news_story_id) DO UPDATE SET
        content_hash = EXCLUDED.content_hash, embedding = EXCLUDED.embedding, updated_at = now()`;
  } else {
    await prisma.$executeRaw`
      INSERT INTO search_embeddings (id, stock_research_id, content_hash, embedding)
      VALUES (gen_random_uuid(), ${target.stockResearchId}, ${contentHash}, ${vector}::vector)
      ON CONFLICT (stock_research_id) DO UPDATE SET
        content_hash = EXCLUDED.content_hash, embedding = EXCLUDED.embedding, updated_at = now()`;
  }
}
