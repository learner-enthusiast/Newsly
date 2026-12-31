"use client";

import { createLiveUpdates } from "@/lib/live/liveUpdates";
import {
  NEWS_STORY_POLL_MS,
  shouldPollNewsStory,
} from "@/services/news/newsStoryPollingLogic";
import type { NewsStoryPagePayload } from "@/services/news/newsRequestTypes";
import { useCallback, useEffect, useState } from "react";

/** The story was deleted or is no longer visible: polling again cannot help. */
class StoryUnavailableError extends Error {}

async function fetchNewsStoryPage(
  storyId: string,
  signal?: AbortSignal,
): Promise<NewsStoryPagePayload> {
  const response = await fetch(`/api/news/stories/${storyId}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal,
  });
  const payload = (await response.json()) as NewsStoryPagePayload & {
    error?: string;
  };

  if (response.status === 404) {
    throw new StoryUnavailableError("This story is no longer available.");
  }
  if (!response.ok) {
    throw new Error(payload.error ?? "Failed to load story");
  }

  return payload;
}

export function useNewsStoryPolling(
  storyId: string | undefined,
  initialData: NewsStoryPagePayload | null = null,
) {
  const [data, setData] = useState<NewsStoryPagePayload | null>(initialData);
  const [error, setError] = useState<string | null>(null);
  const [pollWarning, setPollWarning] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!storyId) {
      return null;
    }
    const payload = await fetchNewsStoryPage(storyId);
    setData(payload);
    setError(null);
    return payload;
  }, [storyId]);

  useEffect(() => {
    if (!storyId) {
      return;
    }
    const activeStoryId = storyId;

    const abortController = new AbortController();
    let cancelled = false;
    const live = createLiveUpdates("story", activeStoryId);

    async function poll() {
      if (cancelled) {
        return;
      }
      try {
        const payload = await fetchNewsStoryPage(
          activeStoryId,
          abortController.signal,
        );
        if (cancelled) {
          return;
        }
        setPollWarning(null);
        setError(null);
        setData(payload);
        if (shouldPollNewsStory(payload.story)) {
          live.next(poll, NEWS_STORY_POLL_MS);
        } else {
          live.stop();
        }
      } catch (pollError) {
        if (cancelled) {
          return;
        }
        if (
          pollError instanceof DOMException &&
          pollError.name === "AbortError"
        ) {
          return;
        }
        if (pollError instanceof StoryUnavailableError) {
          setError(pollError.message);
          return;
        }
        setPollWarning("Connection issue — still checking your story…");
        live.next(poll, NEWS_STORY_POLL_MS);
      }
    }

    void poll();

    return () => {
      cancelled = true;
      abortController.abort();
      live.stop();
    };
  }, [storyId]);

  return {
    data,
    setData,
    error,
    pollWarning,
    refresh,
    isLoading: Boolean(storyId) && data === null && error === null,
    isPending: Boolean(data?.story.isGenerating),
  };
}
