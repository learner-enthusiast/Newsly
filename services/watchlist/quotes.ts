import { getFullMarketQuotes } from "@/services/upstox/marketQuote";
import type { UpstoxFullMarketQuote } from "@/services/upstox/types";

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
