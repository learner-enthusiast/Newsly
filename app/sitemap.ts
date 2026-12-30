import { appBaseUrl } from "@/lib/api/v1/baseUrl";
import { getCachedSitemapStories } from "@/services/news/publicStoryCache";
import type { MetadataRoute } from "next";

// The database is not reachable from every build machine, so render on request.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = appBaseUrl();
  const stories = await getCachedSitemapStories();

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
