import type { FirecrawlSearchParams } from "@/clients/FireCrawlClient";

type SearchFn = (params: FirecrawlSearchParams) => Promise<{
  web?: unknown[];
  news?: unknown[];
}>;

const UNIT_MS: Record<string, number> = {
  minute: 60_000,
  hour: 3_600_000,
  day: 86_400_000,
  week: 7 * 86_400_000,
  month: 30 * 86_400_000,
};

/** "3 hours ago" to an ISO date; other text is returned unchanged. */
export function absoluteDate(raw: unknown, now = new Date()): string | undefined {
  if (typeof raw !== "string" || !raw.trim()) {
    return undefined;
  }
  const match = /^(\d+)\s+(minute|hour|day|week|month)s?\s+ago$/i.exec(raw.trim());
  return match
    ? new Date(now.getTime() - Number(match[1]) * UNIT_MS[match[2]!.toLowerCase()]!).toISOString()
    : raw.trim();
}

/** Google News `when:1d` becomes Firecrawl's `tbs` time filter. */
export function splitWhen(query: string): { query: string; tbs?: string } {
  const match = /\bwhen:(\d*)([hdwmy])\b/i.exec(query);
  if (!match) {
    return { query };
  }
  return {
    query: query.replace(match[0], " ").replace(/\s+/g, " ").trim(),
    tbs: `qdr:${match[2]!.toLowerCase()}${match[1] === "1" ? "" : match[1]}`,
  };
}

function hostOf(url: string): string {
  return URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : "";
}

/**
 * Backup for Google web and news search, shaped like the SerpApi response.
 * Null when Firecrawl cannot express the search (no query, or a later page).
 */
export async function firecrawlSearchFallback(
  kind: "web" | "news",
  params: Record<string, unknown>,
  search: SearchFn = async (input) =>
    (await import("@/clients/FireCrawlClient")).firecrawlClient.search(input),
): Promise<Record<string, unknown> | null> {
  const raw = typeof params.q === "string" ? params.q.trim() : "";
  if (!raw || (typeof params.start === "number" && params.start > 0)) {
    return null;
  }
  const { query, tbs: when } = splitWhen(raw);
  const tbs = when ?? (typeof params.tbs === "string" ? params.tbs : undefined);
  if (!query) {
    return null;
  }
  const data = await search({
    query,
    source: kind,
    limit: Math.min(typeof params.num === "number" ? params.num : 10, 20),
    ...(tbs ? { tbs } : {}),
    ...(typeof params.location === "string" ? { location: params.location } : {}),
    ...(typeof params.gl === "string" ? { country: params.gl.toUpperCase() } : {}),
  });

  const rows = ((kind === "news" ? data.news : data.web) ?? []) as Array<
    Record<string, unknown>
  >;
  const results = rows
    .filter((row) => typeof row.url === "string" && typeof row.title === "string")
    .map((row, index) => ({
      position: index + 1,
      title: row.title,
      link: row.url,
      snippet: row.snippet ?? row.description,
      ...(kind === "news"
        ? {
            source: hostOf(row.url as string),
            date: absoluteDate(row.date),
            thumbnail: row.imageUrl,
          }
        : { displayed_link: hostOf(row.url as string) }),
    }));
  return {
    search_metadata: { status: "Success", provider: "firecrawl" },
    [kind === "news" ? "news_results" : "organic_results"]: results,
  };
}
