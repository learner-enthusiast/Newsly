import {
  callToolCacheKey,
  prismaToolCallCache,
  type ToolCallCacheStore,
} from "@/clients/callTool";

const MINUTE = 60_000;

/** News goes stale fast; a video transcript never changes. */
export const SEARCH_TTL_MS = {
  news: 15 * MINUTE,
  finance: 15 * MINUTE,
  web: 30 * MINUTE,
  youtube: 6 * 60 * MINUTE,
  transcript: 7 * 24 * 60 * MINUTE,
} as const;

/** Searches in progress, so parallel jobs with one query share one request. */
const inFlight = new Map<string, Promise<unknown>>();

type CachedSearchOptions = {
  /** Stable name, e.g. "serp.google_news". */
  tool: string;
  params: Record<string, unknown>;
  ttlMs: number;
  run: () => Promise<unknown>;
  /** Backup provider, used when `run` throws. Null when it cannot answer this search. */
  fallback?: () => Promise<unknown | null>;
  cache?: ToolCallCacheStore;
};

/** Errors are not reusable, and an unread AI Overview token expires within a minute. */
export function isCacheableSearch(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") {
    return false;
  }
  const { error, ai_overview: overview, search_metadata: metadata } = payload as {
    error?: unknown;
    ai_overview?: { page_token?: unknown; text_blocks?: unknown } | null;
    search_metadata?: { status?: unknown } | null;
  };
  if (error || (metadata?.status != null && metadata.status !== "Success")) {
    return false;
  }
  return !(overview?.page_token && !overview.text_blocks);
}

async function searchOnce(key: string, options: CachedSearchOptions): Promise<unknown> {
  const cache = options.cache ?? prismaToolCallCache;
  try {
    const cached = await cache.get(key, new Date());
    if (cached !== undefined) {
      return cached;
    }
  } catch (error) {
    console.warn("[search] cache read failed", error);
  }

  let payload: unknown;
  try {
    payload = await options.run();
  } catch (error) {
    const backup = await options.fallback?.().catch((fallbackError: unknown) => {
      console.warn(`[search] backup provider failed for ${options.tool}`, fallbackError);
      return null;
    });
    if (backup == null) {
      throw error;
    }
    console.warn(`[search] ${options.tool} failed; used the backup provider`);
    // Not cached, so the next search tries the main provider again.
    return backup;
  }

  if (isCacheableSearch(payload)) {
    try {
      await cache.set(
        key,
        options.tool,
        // Postgres JSON cannot hold NUL characters.
        JSON.parse(JSON.stringify(payload).replaceAll("\\u0000", "")),
        new Date(Date.now() + options.ttlMs),
      );
    } catch (error) {
      console.warn("[search] cache write failed", error);
    }
  }
  return payload;
}

/** Run a search, reusing a recent result for the same parameters. */
export async function cachedSearch(options: CachedSearchOptions): Promise<unknown> {
  if (options.params.no_cache === true) {
    return options.run();
  }
  const { timeout: _timeout, ...keyParams } = options.params;
  const key = callToolCacheKey(options.tool, keyParams);
  const running = inFlight.get(key);
  if (running) {
    return running;
  }
  const search = searchOnce(key, options).finally(() => inFlight.delete(key));
  inFlight.set(key, search);
  return search;
}
