import { prisma } from "@/db";
import type { DayMove } from "@/services/watchlist/dayMove";
import type { MoveSource } from "@/services/watchlist/watchlistTypes";

export function listWatchlistItems(userId: string) {
  return prisma.watchlistItem.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
}

export function countWatchlistItems(userId: string) {
  return prisma.watchlistItem.count({ where: { userId } });
}

/** Adding a stock twice keeps the first entry. */
export function addWatchlistItem(input: {
  userId: string;
  instrumentKey: string;
  name: string;
  tradingSymbol: string;
}) {
  const { userId, instrumentKey } = input;
  return prisma.watchlistItem.upsert({
    where: { userId_instrumentKey: { userId, instrumentKey } },
    create: input,
    update: {},
  });
}

/** False when the item does not exist or belongs to someone else. */
export async function setWatchlistThreshold(
  userId: string,
  id: string,
  thresholdPercent: number,
): Promise<boolean> {
  const { count } = await prisma.watchlistItem.updateMany({
    where: { id, userId },
    data: { thresholdPercent },
  });
  return count > 0;
}

export async function removeWatchlistItem(userId: string, id: string): Promise<boolean> {
  const { count } = await prisma.watchlistItem.deleteMany({ where: { id, userId } });
  return count > 0;
}

/** Every followed stock once, with the lowest threshold anyone set for it. */
export async function listFollowedInstruments() {
  const rows = await prisma.watchlistItem.groupBy({
    by: ["instrumentKey"],
    _min: { thresholdPercent: true, name: true },
    orderBy: { instrumentKey: "asc" },
  });
  return rows.map((row) => ({
    instrumentKey: row.instrumentKey,
    name: row._min.name ?? row.instrumentKey,
    thresholdPercent: row._min.thresholdPercent ?? 0,
  }));
}

export async function listFollowersToAlert(instrumentKey: string, changePercent: number) {
  const rows = await prisma.watchlistItem.findMany({
    where: { instrumentKey, thresholdPercent: { lte: Math.abs(changePercent) } },
    select: { userId: true },
  });
  return rows.map((row) => row.userId);
}

export function findPriceMove(instrumentKey: string, tradingDate: string) {
  return prisma.priceMove.findUnique({
    where: { instrumentKey_tradingDate: { instrumentKey, tradingDate } },
  });
}

/** A retried run keeps the first record, which followers were told about. */
export function savePriceMove(
  input: DayMove & {
    instrumentKey: string;
    tradingDate: string;
    explanation: string | null;
    sources: MoveSource[];
  },
) {
  const { instrumentKey, tradingDate } = input;
  return prisma.priceMove.upsert({
    where: { instrumentKey_tradingDate: { instrumentKey, tradingDate } },
    create: input,
    update: {},
  });
}

/** Newest first. */
export function listPriceMovesSince(instrumentKeys: string[], tradingDate: string) {
  return prisma.priceMove.findMany({
    where: { instrumentKey: { in: instrumentKeys }, tradingDate: { gte: tradingDate } },
    orderBy: { tradingDate: "desc" },
  });
}

export async function listFollowers(instrumentKey: string): Promise<string[]> {
  const rows = await prisma.watchlistItem.findMany({
    where: { instrumentKey },
    select: { userId: true },
  });
  return rows.map((row) => row.userId);
}

export async function findHoldingPeriod(instrumentKey: string): Promise<string | null> {
  const row = await prisma.stockHoldingPeriod.findUnique({ where: { instrumentKey } });
  return row?.period ?? null;
}

export function saveHoldingPeriod(instrumentKey: string, period: string) {
  return prisma.stockHoldingPeriod.upsert({
    where: { instrumentKey },
    create: { instrumentKey, period },
    update: { period },
  });
}
