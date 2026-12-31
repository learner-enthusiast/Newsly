import { isUpstoxConfigured } from "@/clients/upstoxClient";
import { istDateKey } from "@/lib/usage/istTime";
import {
  createIdempotentNotification,
  watchlistMoveNotification,
} from "@/services/notifications/pipelineNotifications";
import { getInstrumentByKey } from "@/repositories/instrument";
import {
  addWatchlistItem,
  countWatchlistItems,
  findPriceMove,
  listFollowersToAlert,
  listPriceMovesSince,
  listWatchlistItems,
  savePriceMove,
} from "@/repositories/watchlist";
import { getFullMarketQuotes } from "@/services/upstox/marketQuote";
import type { UpstoxFullMarketQuote } from "@/services/upstox/types";
import { dayMove, type DayMove } from "@/services/watchlist/dayMove";
import { explainMove } from "@/services/watchlist/explainMove";
import {
  MAX_WATCHLIST_ITEMS,
  moveSourcesSchema,
  type WatchlistEntry,
} from "@/services/watchlist/watchlistTypes";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const WATCHABLE_SEGMENT = "NSE_EQ";

/** Quotes by instrument key. The API keys its answer by symbol instead. */
export async function quotesByInstrument(
  instrumentKeys: string[],
): Promise<Map<string, UpstoxFullMarketQuote>> {
  const { data } = await getFullMarketQuotes(instrumentKeys);
  return new Map(
    Object.values(data ?? {}).flatMap((quote) =>
      quote.instrument_token ? [[quote.instrument_token, quote] as const] : [],
    ),
  );
}

/** The user's stocks with today's price, when available, and why each last moved. */
export async function getWatchlist(userId: string): Promise<WatchlistEntry[]> {
  const items = await listWatchlistItems(userId);
  if (items.length === 0) {
    return [];
  }
  const keys = items.map((item) => item.instrumentKey);
  const [quotes, moves] = await Promise.all([
    isUpstoxConfigured()
      ? quotesByInstrument(keys).catch((error: unknown) => {
          console.warn("[watchlist] quotes failed", error);
          return null;
        })
      : null,
    listPriceMovesSince(keys, istDateKey(new Date(Date.now() - WEEK_MS))),
  ]);
  return items.map((item) => {
    const quote = quotes?.get(item.instrumentKey);
    const today = quote ? dayMove(quote) : null;
    const move = moves.find((row) => row.instrumentKey === item.instrumentKey);
    return {
      id: item.id,
      instrumentKey: item.instrumentKey,
      name: item.name,
      tradingSymbol: item.tradingSymbol,
      thresholdPercent: item.thresholdPercent,
      lastPrice: today?.lastPrice ?? null,
      changePercent: today?.changePercent ?? null,
      move: move
        ? {
            tradingDate: move.tradingDate,
            changePercent: move.changePercent,
            explanation: move.explanation,
            sources: moveSourcesSchema.safeParse(move.sources).data ?? [],
          }
        : null,
    };
  });
}

export async function followInstrument(
  userId: string,
  instrumentKey: string,
): Promise<"added" | "unknown" | "full"> {
  const [instrument, count] = await Promise.all([
    getInstrumentByKey(instrumentKey),
    countWatchlistItems(userId),
  ]);
  if (!instrument || instrument.segment !== WATCHABLE_SEGMENT) {
    return "unknown";
  }
  if (count >= MAX_WATCHLIST_ITEMS) {
    return "full";
  }
  await addWatchlistItem({
    userId,
    instrumentKey,
    name: instrument.name,
    tradingSymbol: instrument.tradingSymbol,
  });
  return "added";
}

/** Explains one stock's move once, then tells everyone whose threshold it crossed. */
export async function recordMoveAndAlert(
  input: DayMove & { instrumentKey: string; name: string; tradingDate: string },
): Promise<{ alerted: number }> {
  const { name, ...move } = input;
  const saved =
    (await findPriceMove(move.instrumentKey, move.tradingDate)) ??
    (await savePriceMove({
      ...move,
      ...(await explainMove({
        instrumentKey: move.instrumentKey,
        name,
        date: move.tradingDate,
        changePercent: move.changePercent,
      }).catch((error: unknown) => {
        // The move itself is still worth an alert.
        console.error("[watchlist] explanation failed", error);
        return { explanation: null, sources: [] };
      })),
    }));
  const followers = await listFollowersToAlert(saved.instrumentKey, saved.changePercent);
  const results = await Promise.all(
    followers.map((userId) =>
      createIdempotentNotification(
        watchlistMoveNotification({
          userId,
          name,
          instrumentKey: saved.instrumentKey,
          tradingDate: saved.tradingDate,
          changePercent: saved.changePercent,
          explanation: saved.explanation,
        }),
      ),
    ),
  );
  return { alerted: results.filter((result) => result.created).length };
}
