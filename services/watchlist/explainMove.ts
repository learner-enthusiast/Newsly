import { runPriceMoveAgent } from "@/Agents/watchlist/PriceMoveAgent";
import { serpEngines } from "@/SERP";
import { getInstrumentNews } from "@/services/upstox/news";
import { citedExplanation } from "@/services/watchlist/citedExplanation";
import type { MoveSource } from "@/services/watchlist/watchlistTypes";

const MAX_REPORTS = 8;
const RECENT_MS = 3 * 24 * 60 * 60 * 1000;

export type MoveReport = MoveSource & { summary: string; published: string };

type NewsSearchPayload = {
  news_results?: Array<{ title?: string; link?: string; snippet?: string; date?: string }>;
};

async function marketReports(instrumentKey: string): Promise<MoveReport[]> {
  const news = await getInstrumentNews({
    instrumentKeys: [instrumentKey],
    pageNumber: 1,
    pageSize: 20,
  });
  const oldest = Date.now() - RECENT_MS;
  return Object.values(news.data ?? {})
    .flat()
    .flatMap((item) =>
      item.heading && item.article_link && (item.published_time ?? 0) >= oldest
        ? [
            {
              title: item.heading,
              url: item.article_link,
              summary: item.summary ?? "",
              published: new Date(item.published_time!).toISOString(),
            },
          ]
        : [],
    );
}

async function searchedReports(name: string): Promise<MoveReport[]> {
  const payload = await serpEngines.searchGoogleNews.fn<NewsSearchPayload>({
    q: `${name} share price when:2d`,
    gl: "in",
    hl: "en",
  });
  return (payload.news_results ?? []).flatMap((item) =>
    item.title && item.link
      ? [
          {
            title: item.title,
            url: item.link,
            summary: item.snippet ?? "",
            published: item.date ?? "",
          },
        ]
      : [],
  );
}

/** Reports about the stock from the past days; a news search only when the feed has none. */
async function findReports(instrumentKey: string, name: string): Promise<MoveReport[]> {
  const fromFeed = await marketReports(instrumentKey).catch((error: unknown) => {
    console.warn("[watchlist] instrument news failed", error);
    return [];
  });
  const reports = fromFeed.length > 0 ? fromFeed : await searchedReports(name);
  return reports
    .filter((report) => /^https?:\/\//.test(report.url))
    .slice(0, MAX_REPORTS);
}

export async function explainMove(input: {
  instrumentKey: string;
  name: string;
  date: string;
  changePercent: number;
}) {
  const reports = await findReports(input.instrumentKey, input.name);
  if (reports.length === 0) {
    return { explanation: null, sources: [] };
  }
  const result = await runPriceMoveAgent({
    name: input.name,
    date: input.date,
    changePercent: input.changePercent,
    reports: reports.map(({ title, summary, published }, index) => ({
      number: index + 1,
      title,
      summary: summary.slice(0, 1_500),
      published,
    })),
    abortSignal: AbortSignal.timeout(45_000),
  });
  return citedExplanation(result.explained ? result.sentences : [], reports);
}
