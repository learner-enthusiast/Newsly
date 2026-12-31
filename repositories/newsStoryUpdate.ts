import { prisma } from "@/db";

type RecordStoryUpdateInput = {
  storyId: string;
  runId: string;
  reason: string;
  changes: string[];
  previous: { title: string; summary: string };
  newSources: Array<{ title: string; url: string; domain: string }>;
};

/** Keeps what a refresh changed. A retried run keeps its first record, which has the real "before". */
export async function recordStoryUpdate(input: RecordStoryUpdateInput): Promise<void> {
  await prisma.newsStoryUpdate.upsert({
    where: { newsStoryId_runId: { newsStoryId: input.storyId, runId: input.runId } },
    create: {
      newsStoryId: input.storyId,
      runId: input.runId,
      reason: input.reason,
      changes: input.changes,
      previousTitle: input.previous.title,
      previousSummary: input.previous.summary,
      newSources: input.newSources.map(({ title, url, domain }) => ({ title, url, domain })),
    },
    update: {},
  });
}
