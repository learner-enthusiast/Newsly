import { NewsStoriesListView } from "@/components/news/results/NewsStoriesListView";
import { pageMetadata } from "@/lib/seo/metadata";
import {
  listPublicNewsStories,
  PUBLIC_NEWS_STORIES_DEFAULT_LIMIT,
} from "@/services/news/apiService";
import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type NewsStoriesPageProps = {
  searchParams: Promise<{ page?: string | string[] }>;
};

/** Upper bound keeps the database offset within range. */
const MAX_PAGE = 100_000;

async function readPage(searchParams: NewsStoriesPageProps["searchParams"]) {
  const { page } = await searchParams;
  const parsed = Number.parseInt(Array.isArray(page) ? (page[0] ?? "") : (page ?? ""), 10);
  return parsed > 0 ? Math.min(parsed, MAX_PAGE) : 1;
}

export async function generateMetadata({
  searchParams,
}: NewsStoriesPageProps): Promise<Metadata> {
  const page = await readPage(searchParams);
  return pageMetadata({
    title: page > 1 ? `Community stories, page ${page}` : "Community stories",
    description:
      "Browse top-voted news stories from the Newsly community, ranked by upvotes and recency.",
    path: page > 1 ? `/newsStory?page=${page}` : "/newsStory",
  });
}

export default async function NewsStoriesPage({
  searchParams,
}: NewsStoriesPageProps) {
  const page = await readPage(searchParams);
  const [initialData, { userId }] = await Promise.all([
    listPublicNewsStories({
      page,
      limit: PUBLIC_NEWS_STORIES_DEFAULT_LIMIT,
      viewerUserId: null,
    }),
    auth(),
  ]);
  if (page > 1 && initialData.stories.length === 0) {
    notFound();
  }

  return (
    <NewsStoriesListView
      key={page}
      initialPage={page}
      initialData={initialData}
      initialSignedIn={userId != null}
    />
  );
}
