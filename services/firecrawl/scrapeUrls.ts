import { runNewsContentCleanerAgent } from "@/Agents/news/NewsContentCleanerAgent";
import {
  callToolCacheKey,
  prismaToolCallCache,
  type ToolCallCacheStore,
} from "@/clients/callTool";
import { firecrawlClient } from "@/clients/FireCrawlClient";
import { scrapeMarkdownFromFirecrawl } from "@/services/chat/chatSerpResearch";
import { z } from "zod";

export type FirecrawlScrapeBundle = {
  markdown: string | null;
  /** Page metadata only (title, og:image, …); enough for `resolveArticleImageUrl`. */
  raw: unknown;
};

const CACHE_TOOL = "firecrawl.scrape";
/** Long enough to share a page across briefings and chats, short enough for live news. */
const CACHE_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_CACHED_CHARS = 500_000;

const cachedScrapeSchema = z.object({
  markdown: z.string().min(1),
  metadata: z.record(z.string(), z.unknown()),
});

type ScrapeDeps = {
  scrape: (params: { url: string }) => Promise<unknown>;
  cache: ToolCallCacheStore;
};

const defaultDeps: ScrapeDeps = {
  scrape: (params) => firecrawlClient.scrape(params),
  cache: prismaToolCallCache,
};

/** Scrapes in progress, so parallel jobs that want one page share one request. */
const inFlight = new Map<string, Promise<FirecrawlScrapeBundle>>();

function urlWithoutHash(raw: string): string {
  try {
    const url = new URL(raw);
    url.hash = "";
    return url.toString();
  } catch {
    return raw;
  }
}

async function readOrScrape(
  url: string,
  key: string,
  deps: ScrapeDeps,
): Promise<FirecrawlScrapeBundle> {
  try {
    const cached = cachedScrapeSchema.safeParse(await deps.cache.get(key, new Date()));
    if (cached.success) {
      return { markdown: cached.data.markdown, raw: { metadata: cached.data.metadata } };
    }
  } catch (error) {
    console.warn("[firecrawl] cache read failed", error);
  }

  const scraped = await deps.scrape({ url });
  const markdown = scrapeMarkdownFromFirecrawl(scraped);
  if (markdown && markdown.length <= MAX_CACHED_CHARS) {
    try {
      const metadata = (scraped as { metadata?: unknown }).metadata ?? {};
      await deps.cache.set(
        key,
        CACHE_TOOL,
        // Postgres JSON cannot hold NUL characters.
        JSON.parse(JSON.stringify({ markdown, metadata }).replaceAll("\\u0000", "")),
        new Date(Date.now() + CACHE_TTL_MS),
      );
    } catch (error) {
      console.warn("[firecrawl] cache write failed", error);
    }
  }
  return { markdown, raw: scraped };
}

/** Scrape one URL, reusing a recent result. Throws when Firecrawl fails. */
export function scrapeUrlCached(
  url: string,
  deps: ScrapeDeps = defaultDeps,
): Promise<FirecrawlScrapeBundle> {
  const target = urlWithoutHash(url);
  const key = callToolCacheKey(CACHE_TOOL, { url: target });
  const running = inFlight.get(key);
  if (running) {
    return running;
  }
  const scrape = readOrScrape(target, key, deps).finally(() => inFlight.delete(key));
  inFlight.set(key, scrape);
  return scrape;
}

/**
 * Scrape every URL at once. A failed scrape is null so callers can keep their
 * existing fallback. Result order matches the input.
 */
export async function scrapeUrlsWithFirecrawlRaw(
  urls: string[],
): Promise<Array<FirecrawlScrapeBundle | null>> {
  return Promise.all(urls.map((url) => scrapeUrlCached(url).catch(() => null)));
}

export type ScrapedArticle = {
  content: string;
  raw: unknown;
};

/**
 * Scrape one page and clean it straight away, so a slow page never holds up the
 * others. Null when the scrape fails or the page is not an article; throws when
 * the cleaner itself fails.
 */
export async function scrapeAndCleanUrl(
  url: string,
  options: { abortSignal?: AbortSignal } = {},
): Promise<ScrapedArticle | null> {
  const scraped = await scrapeUrlCached(url).catch(() => null);
  const markdown = scraped?.markdown?.trim();
  if (!markdown) {
    return null;
  }
  const cleaned = await runNewsContentCleanerAgent({
    content: markdown,
    abortSignal: options.abortSignal ?? AbortSignal.timeout(180_000),
  });
  return cleaned.isValidArticle
    ? { content: cleaned.cleanedContent, raw: scraped?.raw }
    : null;
}
