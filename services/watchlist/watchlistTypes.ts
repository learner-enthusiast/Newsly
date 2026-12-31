import { z } from "zod";

export const DEFAULT_THRESHOLD_PERCENT = 3;
export const THRESHOLD_CHOICES = [1, 2, 3, 5, 10] as const;
export const MAX_WATCHLIST_ITEMS = 30;

export const thresholdSchema = z.number().min(0.5).max(50);

export const moveSourcesSchema = z.array(z.object({ title: z.string(), url: z.string() }));
export type MoveSource = z.infer<typeof moveSourcesSchema>[number];

export type WatchlistMove = {
  /** "YYYY-MM-DD" */
  tradingDate: string;
  changePercent: number;
  explanation: string | null;
  sources: MoveSource[];
};

export type WatchlistEntry = {
  id: string;
  instrumentKey: string;
  name: string;
  tradingSymbol: string;
  thresholdPercent: number;
  /** Null when quotes are unavailable. */
  lastPrice: number | null;
  changePercent: number | null;
  /** The latest notable move of the past week. */
  move: WatchlistMove | null;
};
