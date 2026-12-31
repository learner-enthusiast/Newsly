import { cachedSearch } from "@/SERP/searchCache";
import { serpEngines } from "@/SERP";
import { listInstrumentsByKeys } from "@/repositories/instrument";
import type {
  CompanyFacts,
  CompanySnapshot,
  CorporateAction,
  KeyRatio,
  Peer,
  ShareHoldings,
} from "@/services/stockData/companyTypes";
import {
  parseCompanyFacts,
  parseCorporateActions,
  parseKeyRatios,
  parsePeerKeys,
  parseShareHoldings,
} from "@/services/stockData/parseCompanyData";
import { sharedFundamentals } from "@/services/stockData/sharedStockData";
import {
  getCompetitors,
  getCorporateActions,
  getKeyRatios,
  getShareHoldings,
} from "@/services/upstox/fundamentals";
import { dayMove } from "@/services/watchlist/dayMove";
import { quotesByInstrument } from "@/services/watchlist/quotes";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PEERS = 5;

/** NSE equity keys carry the ISIN: "NSE_EQ|INE040A01034". */
export function isinOf(instrumentKey: string): string | null {
  return /^[A-Z]+_EQ\|([A-Z]{2}[A-Z0-9]{9}\d)$/.exec(instrumentKey)?.[1] ?? null;
}

export async function companyActions(isin: string): Promise<CorporateAction[]> {
  const { data } = await sharedFundamentals("getCorporateActions", isin, () =>
    getCorporateActions(isin),
  );
  return parseCorporateActions(data);
}

export async function companyShareHoldings(isin: string): Promise<ShareHoldings | null> {
  const { data } = await sharedFundamentals("getShareHoldings", isin, () => getShareHoldings(isin));
  return parseShareHoldings(data);
}

async function companyRatios(isin: string): Promise<KeyRatio[]> {
  const { data } = await sharedFundamentals("getKeyRatios", isin, () => getKeyRatios(isin));
  return parseKeyRatios(data);
}

async function companyPeers(isin: string): Promise<Peer[]> {
  const { data } = await sharedFundamentals("getCompetitors", isin, () => getCompetitors(isin));
  const keys = parsePeerKeys(data, isin).slice(0, MAX_PEERS);
  if (keys.length === 0) {
    return [];
  }
  const [instruments, quotes, ratios] = await Promise.all([
    listInstrumentsByKeys(keys),
    orNull("peer quotes", quotesByInstrument(keys)),
    Promise.all(
      keys.map((key) => {
        const peerIsin = isinOf(key);
        return peerIsin ? orNull("peer ratios", companyRatios(peerIsin)) : null;
      }),
    ),
  ]);
  return keys.flatMap((instrumentKey, index) => {
    const instrument = instruments.find((row) => row.instrumentKey === instrumentKey);
    // A peer nobody can name is not worth a row.
    if (!instrument) {
      return [];
    }
    const quote = quotes?.get(instrumentKey);
    const ratio = (name: string) =>
      ratios[index]?.find((row) => row.name === name)?.company ?? null;
    return [
      {
        instrumentKey,
        name: instrument.shortName ?? instrument.name,
        tradingSymbol: instrument.tradingSymbol,
        changePercent: quote ? (dayMove(quote)?.changePercent ?? null) : null,
        priceToEarnings: ratio("P/E"),
        returnOnEquity: ratio("ROE"),
      },
    ];
  });
}

/** One Google Finance search a week for each company, whoever asks. */
async function companyFacts(tradingSymbol: string, exchange: string): Promise<CompanyFacts | null> {
  const saved = (await cachedSearch({
    tool: "stock.facts",
    params: { tradingSymbol, exchange },
    ttlMs: WEEK_MS,
    run: async () => ({
      facts: parseCompanyFacts(
        await serpEngines.searchGoogleFinance.fn({
          q: `${tradingSymbol}:${exchange}`,
          gl: "in",
          hl: "en",
        }),
      ),
    }),
  })) as { facts: CompanyFacts | null };
  return saved.facts;
}

async function orNull<T>(what: string, work: Promise<T>): Promise<T | null> {
  try {
    return await work;
  } catch (error) {
    console.warn(`[stock-data] ${what} failed`, error);
    return null;
  }
}

/** Everything the company panel shows. A source that fails leaves its part empty. */
export async function getCompanySnapshot(instrument: {
  instrumentKey: string;
  name: string;
  tradingSymbol: string;
  exchange: string;
}): Promise<CompanySnapshot | null> {
  const isin = isinOf(instrument.instrumentKey);
  if (!isin) {
    return null;
  }
  const [facts, ratios, peers, shareHoldings, actions] = await Promise.all([
    orNull("facts", companyFacts(instrument.tradingSymbol, instrument.exchange)),
    orNull("ratios", companyRatios(isin)),
    orNull("peers", companyPeers(isin)),
    orNull("share holdings", companyShareHoldings(isin)),
    orNull("corporate actions", companyActions(isin)),
  ]);
  return {
    name: instrument.name,
    tradingSymbol: instrument.tradingSymbol,
    facts,
    ratios: ratios ?? [],
    peers: peers ?? [],
    shareHoldings,
    actions: actions ?? [],
  };
}
