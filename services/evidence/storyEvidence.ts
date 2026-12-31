import { createHash } from "node:crypto";
import { z } from "zod";
import { runStoryEvidenceAgent } from "@/Agents/news/StoryEvidenceAgent";
import { prisma } from "@/db";
import { getNewsStoryWithSourcesForPage } from "@/repositories/newsStory";
import { buildEvidenceBlocks, storyPlainText } from "@/services/evidence/evidenceText";
import type {
  StoryEvidenceClaim,
  StoryEvidencePayload,
} from "@/services/evidence/evidenceTypes";
import { verifyEvidence } from "@/services/evidence/verifyEvidence";

const MAX_SOURCES = 8;
const MAX_SOURCE_CHARS = 12_000;

const newSourcesSchema = z.array(
  z.object({ title: z.string(), url: z.string(), domain: z.string() }),
);

function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

/** Checks one story against its sources and replaces its stored claims. */
export async function checkStoryEvidence(storyId: string): Promise<{ claims: number }> {
  const story = await prisma.newsStory.findUnique({
    where: { id: storyId },
    select: {
      content: true,
      sources: {
        select: { id: true, title: true, scrapedContent: true, transcript: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  const storyText = storyPlainText(story?.content ?? "");
  const sources = (story?.sources ?? [])
    .map((source) => ({
      id: source.id,
      title: source.title,
      text: (source.scrapedContent ?? source.transcript ?? "").trim().slice(0, MAX_SOURCE_CHARS),
    }))
    .filter((source) => source.text)
    .slice(0, MAX_SOURCES);
  if (!story || !storyText || sources.length === 0) {
    return { claims: 0 };
  }

  const output = await runStoryEvidenceAgent({
    storyText,
    sources: sources.map(({ title, text }, index) => ({
      sourceNumber: index + 1,
      title,
      text,
    })),
    abortSignal: AbortSignal.timeout(180_000),
  });
  const verified = verifyEvidence(storyText, sources, output);
  const contentHash = hashContent(story.content);
  await prisma.$transaction([
    prisma.storyClaim.deleteMany({ where: { newsStoryId: storyId } }),
    prisma.storyClaim.createMany({
      data: verified.map((claim) => ({ ...claim, newsStoryId: storyId, contentHash })),
    }),
  ]);
  return { claims: verified.length };
}

/** Evidence and update history for one viewer; null when they may not see the story. */
export async function getStoryEvidence(
  storyId: string,
  viewerUserId: string,
): Promise<StoryEvidencePayload | null> {
  if (!z.uuid().safeParse(storyId).success) {
    return null;
  }
  const page = await getNewsStoryWithSourcesForPage(storyId, viewerUserId);
  if (!page) {
    return null;
  }
  const [rows, updates, sourcesWithText] = await Promise.all([
    prisma.storyClaim.findMany({
      where: { newsStoryId: storyId, contentHash: hashContent(page.story.content) },
      orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      include: { source: { select: { title: true, url: true, domain: true } } },
    }),
    prisma.newsStoryUpdate.findMany({
      where: { newsStoryId: storyId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.newsSource.count({
      where: {
        newsStoryId: storyId,
        OR: [{ scrapedContent: { not: null } }, { transcript: { not: null } }],
      },
    }),
  ]);

  const claims = new Map<number, StoryEvidenceClaim>();
  for (const row of rows) {
    const claim = claims.get(row.position) ?? { sentence: row.sentence, passages: [] };
    claim.passages.push({ quote: row.quote, stance: row.stance, source: row.source });
    claims.set(row.position, claim);
  }
  const claimList = [...claims.values()];

  return {
    claims: claimList,
    blocks: claimList.length > 0 ? buildEvidenceBlocks(page.story.content, claimList) : [],
    updates: updates.map((update) => ({
      id: update.id,
      createdAt: update.createdAt.toISOString(),
      reason: update.reason,
      changes: update.changes,
      previousTitle: update.previousTitle,
      previousSummary: update.previousSummary,
      newSources: newSourcesSchema.catch([]).parse(update.newSources),
    })),
    canCheck: sourcesWithText > 0,
  };
}
