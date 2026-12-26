import { appBaseUrl } from "@/lib/api/v1/baseUrl";
import { listPublicStoriesForSitemap } from "@/repositories/newsStory";
import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";

// The database is not reachable from every build machine, so render on request.
export const dynamic = "force-dynamic";

/** Below the 50,000-URL sitemap limit and Next's 2 MB cache-entry limit. */
const MAX_STORIES = 10_000;

const getStoryEntries = unstable_cache(
  async () =>
    (await listPublicStoriesForSitemap(MAX_STORIES)).map((story) => ({
      id: story.id,
      createdAt: story.createdAt.toISOString(),
    })),
  ["sitemap-stories"],
  { revalidate: 3600 },
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = appBaseUrl();
  const stories = await getStoryEntries();

  return [
    { url: `${baseUrl}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/newsStory`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${baseUrl}/pricing`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/docs/api`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/feature-request`, changeFrequency: "yearly", priority: 0.2 },
    ...stories.map((story) => ({
      url: `${baseUrl}/newsStory/${story.id}`,
      lastModified: story.createdAt,
    })),
  ];
}
