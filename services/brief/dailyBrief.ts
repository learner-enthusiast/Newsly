import { runDailyBriefAgent } from "@/Agents/brief/DailyBriefAgent";
import { speak } from "@/clients/speechClient";
import { istDateKey } from "@/lib/usage/istTime";
import {
  findDailyBrief,
  getBriefAudio,
  getReaderSignals,
  listRecentPublicStories,
  saveBriefAudio,
  saveDailyBrief,
} from "@/repositories/brief";
import { listPriceMovesSince, listWatchlistItems } from "@/repositories/watchlist";
import { briefLinesSchema, type BriefLine, type PersonalStory } from "@/services/brief/briefTypes";
import { rankForReader } from "@/services/brief/rankStories";
import { formatChange } from "@/services/watchlist/dayMove";

const DAY_MS = 24 * 60 * 60 * 1000;
const RECENT_DAYS = 3;
const CANDIDATES = 60;
const STORIES = 5;
const MAX_MOVES = 3;

/** Recent public stories in the order this reader is likely to want them. No model call. */
export async function getPersonalStories(userId: string): Promise<PersonalStory[]> {
  const [stories, signals] = await Promise.all([
    listRecentPublicStories(new Date(Date.now() - RECENT_DAYS * DAY_MS), CANDIDATES),
    getReaderSignals(userId),
  ]);
  const categories = new Map<string, number>();
  const add = (category: string, amount: number) => {
    const key = category.toLowerCase();
    categories.set(key, (categories.get(key) ?? 0) + amount);
  };
  signals.votes.forEach((row) => add(row.category, row.vote === "UP" ? 1 : -1));
  signals.savedCategories.forEach((category) => add(category, 1));
  return rankForReader(stories, { categories, companies: signals.companies }, STORIES);
}

/** Yesterday's and today's notable moves among followed stocks, biggest first. */
async function followedMoves(userId: string) {
  const items = await listWatchlistItems(userId);
  const moves = await listPriceMovesSince(
    items.map((item) => item.instrumentKey),
    istDateKey(new Date(Date.now() - DAY_MS)),
  );
  return moves
    .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
    .slice(0, MAX_MOVES)
    .map((move) => ({
      name: items.find((item) => item.instrumentKey === move.instrumentKey)!.name,
      ...move,
    }));
}

export async function getTodaysBrief(userId: string) {
  const row = await findDailyBrief(userId, istDateKey(new Date()));
  return row ? { id: row.id, lines: briefLinesSchema.parse(row.lines) } : null;
}

/** Today's brief, written on first request. Null when there is nothing to report. */
export async function writeTodaysBrief(
  userId: string,
): Promise<{ id: string; lines: BriefLine[] } | null> {
  const existing = await getTodaysBrief(userId);
  if (existing) {
    return existing;
  }
  const [stories, moves] = await Promise.all([getPersonalStories(userId), followedMoves(userId)]);
  const items = [
    ...moves.map((move) => ({
      storyId: null,
      title: `${move.name} moved ${formatChange(move.changePercent)} on ${move.tradingDate}`,
      detail: move.explanation ?? "No published report explains the move.",
    })),
    ...stories.map((story) => ({ storyId: story.id, title: story.title, detail: story.summary })),
  ];
  if (items.length === 0) {
    return null;
  }
  const { lines } = await runDailyBriefAgent({
    items: items.map(({ title, detail }, index) => ({ number: index + 1, title, detail })),
    abortSignal: AbortSignal.timeout(45_000),
  });
  const known = lines.flatMap(({ text, item }) => {
    const source = items[item - 1];
    return source ? [{ text, storyId: source.storyId }] : [];
  });
  if (known.length === 0) {
    throw new Error("The brief had no usable lines");
  }
  const saved = await saveDailyBrief(userId, istDateKey(new Date()), known);
  return { id: saved.id, lines: briefLinesSchema.parse(saved.lines) };
}

/** MP3 of today's brief, recorded once. Null when no brief was written today. */
export async function getTodaysBriefAudio(userId: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const brief = await getTodaysBrief(userId);
  if (!brief) {
    return null;
  }
  const saved = await getBriefAudio(brief.id);
  if (saved) {
    return saved;
  }
  const audio = await speak(brief.lines.map((line) => line.text).join("\n\n"));
  await saveBriefAudio(brief.id, audio);
  return audio;
}
