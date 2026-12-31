import { istDateKey } from "@/lib/usage/istTime";
import type { UpstoxFullMarketQuote } from "@/services/upstox/types";

export type DayMove = { lastPrice: number; previousClose: number; changePercent: number };

function isPositive(value: number | undefined): value is number {
  return value != null && Number.isFinite(value) && value > 0;
}

/** The move since the previous close, or null when the quote lacks the numbers. */
export function dayMove(quote: UpstoxFullMarketQuote): DayMove | null {
  const lastPrice = quote.last_price;
  if (!isPositive(lastPrice)) {
    return null;
  }
  // After the close the feed can already report today's close as the previous one,
  // so the net change is used first.
  const previousClose =
    quote.net_change != null ? lastPrice - quote.net_change : quote.prev_close_price;
  if (!isPositive(previousClose)) {
    return null;
  }
  const changePercent = ((lastPrice - previousClose) / previousClose) * 100;
  return { lastPrice, previousClose, changePercent: Math.round(changePercent * 100) / 100 };
}

/** False on holidays and for suspended stocks, whose quote repeats an earlier day. */
export function tradedOn(quote: UpstoxFullMarketQuote, dateKey: string): boolean {
  const lastTrade = Number(quote.last_trade_time);
  return Number.isFinite(lastTrade) && lastTrade > 0 && istDateKey(new Date(lastTrade)) === dateKey;
}

export function formatChange(changePercent: number): string {
  return `${changePercent > 0 ? "+" : ""}${changePercent.toFixed(2)}%`;
}
