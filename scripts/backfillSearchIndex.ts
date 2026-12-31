/**
 * Index existing stories and reports for meaning-based search. New ones are
 * indexed by the pipelines. Safe to rerun: unchanged content is skipped.
 *
 *   node --env-file=.env --import tsx scripts/backfillSearchIndex.ts
 */

import { prisma } from "@/db";
import { indexReportForSearch, indexStoryForSearch } from "@/services/search/indexContent";

const BATCH = 5;

async function indexAll(ids: string[], index: (id: string) => Promise<boolean>) {
  let indexed = 0;
  for (let at = 0; at < ids.length; at += BATCH) {
    const results = await Promise.all(ids.slice(at, at + BATCH).map(index));
    indexed += results.filter(Boolean).length;
  }
  return indexed;
}

async function main() {
  const [stories, reports] = await Promise.all([
    prisma.newsStory.findMany({
      where: { generationError: null, NOT: { slug: { startsWith: "pending-" } } },
      select: { id: true },
    }),
    prisma.stockResearch.findMany({
      where: { reportMarkdown: { not: null } },
      select: { id: true },
    }),
  ]);
  const storyCount = await indexAll(stories.map((row) => row.id), indexStoryForSearch);
  const reportCount = await indexAll(reports.map((row) => row.id), indexReportForSearch);
  console.log(
    `Indexed ${storyCount} of ${stories.length} stories and ${reportCount} of ${reports.length} reports.`,
  );
}

main().then(
  () => process.exit(0),
  (error: unknown) => {
    console.error(error);
    process.exit(1);
  },
);
