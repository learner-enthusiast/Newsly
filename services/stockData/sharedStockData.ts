import { cachedSearch } from "@/SERP/searchCache";
import type { ToolCallCacheStore } from "@/clients/callTool";
import type { UpstoxApiKey } from "@/services/upstox/index";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Company data by ISIN. It changes with filings, not with the market. */
const FUNDAMENTALS_TTL_MS = {
  getCompanyProfile: 7 * 24 * HOUR,
  getKeyRatios: 12 * HOUR,
  getShareHoldings: 12 * HOUR,
  getBalanceSheet: 24 * HOUR,
  getIncomeStatement: 24 * HOUR,
  getCashFlow: 24 * HOUR,
  getCorporateActions: 12 * HOUR,
  getCompetitors: 7 * 24 * HOUR,
} satisfies Partial<Record<UpstoxApiKey, number>>;

/** Data that is the same for everyone who asks about an instrument on one day. */
const INSTRUMENT_TTL_MS: Partial<Record<UpstoxApiKey, number>> = {
  getFullMarketQuotes: MINUTE,
  getOhlcQuotes: MINUTE,
  getHistoricalCandles: 30 * MINUTE,
  getIntradayCandles: 5 * MINUTE,
  getInstrumentNews: 15 * MINUTE,
  getOptionContracts: 12 * HOUR,
  getMarketHolidays: 24 * HOUR,
  getMarketTimings: 12 * HOUR,
};

export type FundamentalsApi = keyof typeof FUNDAMENTALS_TTL_MS;

function isFundamentalsApi(tool: UpstoxApiKey): tool is FundamentalsApi {
  return tool in FUNDAMENTALS_TTL_MS;
}

/** One company's data, fetched once and shared by reports, chats and watchlists. */
export async function sharedFundamentals<T>(
  tool: FundamentalsApi,
  isin: string,
  run: () => Promise<T>,
  cache?: ToolCallCacheStore,
): Promise<T> {
  return (await cachedSearch({
    tool: `upstox.${tool}`,
    params: { isin: isin.trim().toUpperCase() },
    ttlMs: FUNDAMENTALS_TTL_MS[tool],
    run,
    cache,
  })) as T;
}

/** Runs an Upstox call for a report or a chat, sharing the answer where that is safe. */
export async function sharedInstrumentCall(input: {
  tool: UpstoxApiKey;
  isin: string | null | undefined;
  /** Everything else that changes the answer. */
  params: Record<string, unknown>;
  run: () => Promise<unknown>;
  cache?: ToolCallCacheStore;
}): Promise<unknown> {
  const { tool, isin, params, run, cache } = input;
  if (isFundamentalsApi(tool)) {
    return isin ? sharedFundamentals(tool, isin, run, cache) : run();
  }
  const ttlMs = INSTRUMENT_TTL_MS[tool];
  return ttlMs ? cachedSearch({ tool: `upstox.${tool}`, params, ttlMs, run, cache }) : run();
}
