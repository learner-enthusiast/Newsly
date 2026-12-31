import { prisma } from "@/db";
import { publicNewsStoryWhere } from "@/services/news/newsStoryAccess";
import type { BriefLine } from "@/services/brief/briefTypes";

const RECENT_VOTES = 100;
const RECENT_SAVES = 100;

/** Public stories since `since`, most important first. */
export function listRecentPublicStories(since: Date, limit: number) {
  return prisma.newsStory.findMany({
    where: { AND: [publicNewsStoryWhere, { createdAt: { gte: since } }] },
    select: { id: true, title: true, summary: true, category: true },
    orderBy: [{ importanceScore: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    take: limit,
  });
}

/** What a user saved, voted on and follows. */
export async function getReaderSignals(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      savedStories: true,
      newsStoryVotes: {
        select: { vote: true, newsStory: { select: { category: true } } },
        orderBy: { createdAt: "desc" },
        take: RECENT_VOTES,
      },
      watchlistItems: { select: { name: true } },
    },
  });
  const saved = await prisma.newsStory.findMany({
    where: { id: { in: user.savedStories.slice(-RECENT_SAVES) } },
    select: { category: true },
  });
  return {
    votes: user.newsStoryVotes.map((row) => ({ vote: row.vote, category: row.newsStory.category })),
    savedCategories: saved.map((row) => row.category),
    companies: user.watchlistItems.map((row) => row.name),
  };
}

export function findDailyBrief(userId: string, dateKey: string) {
  return prisma.dailyBrief.findUnique({
    where: { userId_dateKey: { userId, dateKey } },
    select: { id: true, lines: true },
  });
}

/** Two requests at once keep the first brief. */
export function saveDailyBrief(userId: string, dateKey: string, lines: BriefLine[]) {
  return prisma.dailyBrief.upsert({
    where: { userId_dateKey: { userId, dateKey } },
    create: { userId, dateKey, lines },
    update: {},
    select: { id: true, lines: true },
  });
}

export async function getBriefAudio(id: string) {
  const row = await prisma.dailyBrief.findUnique({ where: { id }, select: { audio: true } });
  return row?.audio ?? null;
}

export function saveBriefAudio(id: string, audio: Uint8Array<ArrayBuffer>) {
  return prisma.dailyBrief.update({ where: { id }, data: { audio }, select: { id: true } });
}

export async function deleteBriefsBefore(date: Date): Promise<number> {
  const { count } = await prisma.dailyBrief.deleteMany({ where: { createdAt: { lt: date } } });
  return count;
}
