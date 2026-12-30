import { NewsStoryPageClient } from "@/components/news/results/NewsStoryPageClient";
import { JsonLd } from "@/components/seo/JsonLd";
import { appBaseUrl } from "@/lib/api/v1/baseUrl";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  pageMetadata,
  privatePageMetadata,
  toMetaDescription,
} from "@/lib/seo/metadata";
import { httpsImageUrl, storyStructuredData } from "@/lib/seo/structuredData";
import { getNewsStoryPageResult } from "@/services/news/apiService";
import { getCachedPublicStory } from "@/services/news/publicStoryCache";
import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";

type NewsStoryPageProps = {
  params: Promise<{ storyId: string }>;
};

/** What a signed-out visitor may see. Shared by the metadata and the page. */
const loadPublicStory = cache(async (storyId: string) =>
  z.uuid().safeParse(storyId).success
    ? getCachedPublicStory(storyId)
    : null,
);

/** A story only its owner may open (draft, or still being generated). */
async function loadOwnStory(storyId: string) {
  if (!z.uuid().safeParse(storyId).success) {
    return null;
  }
  const viewer = await getAuthenticatedUser();
  return viewer ? getNewsStoryPageResult(storyId, viewer.id) : null;
}

function storyDescription(story: { description: string | null; summary: string }) {
  return toMetaDescription(story.description?.trim() || story.summary);
}

export async function generateMetadata({
  params,
}: NewsStoryPageProps): Promise<Metadata> {
  const { storyId } = await params;
  const story = (await loadPublicStory(storyId))?.story;
  if (!story) {
    return privatePageMetadata("Story");
  }

  const image = httpsImageUrl(story.imageUrl);
  return pageMetadata({
    title: story.title,
    description: storyDescription(story),
    path: `/newsStory/${story.id}`,
    ...(image ? { image: { url: image, alt: story.title } } : {}),
    article: { publishedTime: story.createdAt, section: story.category },
  });
}

export default async function NewsStoryPage({ params }: NewsStoryPageProps) {
  const { storyId } = await params;
  const publicStory = await loadPublicStory(storyId);
  const data = publicStory ?? (await loadOwnStory(storyId));
  if (!data) {
    notFound();
  }
  const { userId } = await auth();

  return (
    <>
      {publicStory ? (
        <JsonLd
          data={storyStructuredData(
            appBaseUrl(),
            publicStory.story,
            storyDescription(publicStory.story),
          )}
        />
      ) : null}
      <NewsStoryPageClient
        key={data.story.id}
        storyId={data.story.id}
        initialData={data}
        initialSignedIn={userId != null}
      />
    </>
  );
}
