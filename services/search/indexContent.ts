import { createHash } from "node:crypto";
import { aiClient } from "@/clients/AIClient";
import { prisma } from "@/db";
import { getSearchEmbeddingHash, saveSearchEmbedding } from "@/repositories/search";

/** Titles and openings carry the meaning; this also stays below the model's input limit. */
const MAX_EMBED_CHARS = 6_000;

type Target = Parameters<typeof getSearchEmbeddingHash>[0];

async function indexText(target: Target, text: string): Promise<boolean> {
  const input = text.trim().slice(0, MAX_EMBED_CHARS);
  if (!input) {
    return false;
  }
  const hash = createHash("sha256").update(input).digest("hex");
  if ((await getSearchEmbeddingHash(target)) === hash) {
    return false;
  }
  await saveSearchEmbedding(target, hash, await aiClient.embedText(input));
  return true;
}

/** True when the story was (re)indexed. */
export async function indexStoryForSearch(storyId: string): Promise<boolean> {
  const story = await prisma.newsStory.findUnique({
    where: { id: storyId },
    select: { title: true, summary: true, content: true },
  });
  return story
    ? indexText({ newsStoryId: storyId }, `${story.title}\n${story.summary}\n${story.content}`)
    : false;
}

/** True when the report was (re)indexed. */
export async function indexReportForSearch(stockResearchId: string): Promise<boolean> {
  const report = await prisma.stockResearch.findUnique({
    where: { id: stockResearchId },
    select: { companyName: true, query: true, reportMarkdown: true },
  });
  return report?.reportMarkdown
    ? indexText(
        { stockResearchId },
        `${report.companyName ?? ""}\n${report.query}\n${report.reportMarkdown}`,
      )
    : false;
}
