/**
 * Cached reads for the public story pages and sitemap, so crawlers don't wake the
 * database. Holds only what a signed-out visitor may see. Routes that publish,
 * unpublish, edit or delete stories must call `expirePublicStories`.
 */

import { listPublicStoriesForSitemap } from "@/repositories/newsStory";
import {
  getNewsStoryPageResult,
  listPublicNewsStories,
  PUBLIC_NEWS_STORIES_DEFAULT_LIMIT,
} from "@/services/news/apiService";
import { getTrendingNewsStories } from "@/services/news/trendingNewsStoriesService";
import { revalidateTag, unstable_cache } from "next/cache";

const TAG = "public-stories";
const HOUR = 60 * 60;

/** Below the 50,000-URL sitemap limit and Next's 2 MB cache-entry limit. */
const MAX_SITEMAP_STORIES = 10_000;

class NotPublicError extends Error {}

const cachedStory = unstable_cache(
  async (storyId: string) => {
    const result = await getNewsStoryPageResult(storyId, null);
    if (!result) {
      // Thrown so "not public" is never cached: the story may be published later.
      throw new NotPublicError();
    }
    return result;
  },
  ["public-story"],
  { revalidate: 24 * HOUR, tags: [TAG] },
);

export async function getCachedPublicStory(storyId: string) {
  try {
    return await cachedStory(storyId);
  } catch (error) {
    if (error instanceof NotPublicError) {
      return null;
    }
    throw error;
  }
}

export const getCachedPublicStoryList = unstable_cache(
  async (page: number) =>
    listPublicNewsStories({
      page,
      limit: PUBLIC_NEWS_STORIES_DEFAULT_LIMIT,
      viewerUserId: null,
    }),
  ["public-story-list"],
  { revalidate: HOUR, tags: [TAG] },
);

/** Votes move this ranking, so it is refreshed more often than the story list. */
export const getCachedTrendingStories = unstable_cache(
  getTrendingNewsStories,
  ["trending-stories"],
  { revalidate: 10 * 60, tags: [TAG] },
);

export const getCachedSitemapStories = unstable_cache(
  async () =>
    (await listPublicStoriesForSitemap(MAX_SITEMAP_STORIES)).map((story) => ({
      id: story.id,
      createdAt: story.createdAt.toISOString(),
    })),
  ["sitemap-stories"],
  { revalidate: 24 * HOUR, tags: [TAG] },
);

/** Drops every cached public story now, so hidden or deleted ones are never served. */
export function expirePublicStories() {
  revalidateTag(TAG, { expire: 0 });
}
