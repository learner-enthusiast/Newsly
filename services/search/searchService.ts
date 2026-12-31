import { runAskAgent } from "@/Agents/search/AskAgent";
import { aiClient } from "@/clients/AIClient";
import { searchByMeaning, searchByWords, type SearchRow } from "@/repositories/search";
import { citedAnswer, fuseRankings } from "@/services/search/rankHits";
import type { AskPayload, SearchHit } from "@/services/search/searchTypes";

const PER_KIND = 12;
const MAX_HITS = 24;
const MAX_ASK_PASSAGES = 8;

const REPORT_PATHS: Record<string, string> = {
  STOCK: "/stockResearch",
  ETF: "/etfResearch",
  MUTUAL_FUND: "/MfResearch",
};

function toHit(row: SearchRow): SearchHit {
  const base =
    row.kind === "story"
      ? "/newsStory"
      : row.kind === "chat"
        ? "/chat"
        : (REPORT_PATHS[row.assetType ?? "STOCK"] ?? "/stockResearch");
  return {
    kind: row.kind,
    id: row.id,
    title: row.title,
    snippet: row.snippet,
    href: `${base}/${row.id}`,
    date: row.date.toISOString(),
  };
}

async function findRows(
  query: string,
  userId: string | null,
  match: "all" | "any",
): Promise<SearchRow[]> {
  const [words, meaning] = await Promise.all([
    searchByWords({ query, userId, match, limit: PER_KIND }),
    userId
      ? aiClient
          .embedText(query)
          .then((embedding) => searchByMeaning({ userId, embedding, limit: PER_KIND }))
          .catch((error: unknown) => {
            // Word search still answers when embeddings are unavailable.
            console.warn("[search] meaning search failed", error);
            return [];
          })
      : [],
  ]);
  return fuseRankings([...words, ...meaning], (row) => `${row.kind}:${row.id}`);
}

/** Guests search public stories by word; members also search by meaning, and their own work. */
export async function searchEverything(
  query: string,
  userId: string | null,
): Promise<SearchHit[]> {
  return (await findRows(query, userId, "all")).slice(0, MAX_HITS).map(toHit);
}

/** Answers only from what the user can already open. Null when nothing matches. */
export async function askYourLibrary(
  question: string,
  userId: string,
): Promise<AskPayload | null> {
  const rows = (await findRows(question, userId, "any")).slice(0, MAX_ASK_PASSAGES);
  if (rows.length === 0) {
    return null;
  }
  const result = await runAskAgent({
    question,
    passages: rows.map((row, index) => ({
      number: index + 1,
      kind: row.kind,
      title: row.title,
      date: row.date.toISOString().slice(0, 10),
      text: row.passage,
    })),
    abortSignal: AbortSignal.timeout(45_000),
  });
  if (!result.answered) {
    return null;
  }
  const sources = rows.map(toHit);
  const answer = citedAnswer(
    result.sentences,
    sources.map((source) => source.href),
  );
  return answer ? { answer, sources } : null;
}
