/**
 * News content cleaner agent (Firecrawl markdown → article body)
 *
 * Role:
 * Pick the lines of a scraped page that belong to its article (no nav, ads, comments)
 * and decide whether the page is a real article, before synthesis or DB storage.
 * The model returns line ranges only; the text is copied from the page in code, so
 * wording and numbers cannot change and output stays a few tokens long.
 *
 * Called from:
 * - `services/news/newsBriefingStages.ts` — briefing and newsletter scrape stage
 * - `inngest/reRunPipeline.ts` — `research-new-evidence`
 * - `inngest/chatPipeline.ts`, `chatstoryPipeline.ts` — chat scrapes
 *
 * Results are cached by page text (`toolCallCache`), so the same page is cleaned once
 * across briefings, newsletters and chats.
 *
 * Model: `NEWS_CONTENT_CLEANER_MODEL` → `RESEARCH_ARTICLE_SELECTOR_MODEL` → defaults.
 *
 * Input: `content` (Firecrawl markdown); optional `model`, `abortSignal`.
 *
 * Output: `{ cleanedContent, isValidArticle, model }` — pipelines drop invalid/empty rows.
 *
 * Does not: summarize, rewrite, change facts, or cluster stories.
 */

import {
  joinKeptLines,
  numberArticleLines,
  splitArticleLines,
} from "@/Agents/news/articleLines";
import { aiClient } from "@/clients/AIClient";
import {
  callToolCacheKey,
  prismaToolCallCache,
  type ToolCallCacheStore,
} from "@/clients/callTool";
import { resolveOpenAiModelId } from "@/lib/openAiModel";
import { z } from "zod";
import { agent } from "@/lib/observability";

/** Bump when the prompt or line splitting changes, so cached results are not reused. */
export const PROMPT_VERSION = "v2-lines";

const CACHE_TOOL = "news.contentCleaner";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_NUMBERED_CHARS = 80_000;
const MAX_OUTPUT_TOKENS = 2_048;

export type NewsContentCleanerParams = {
  content: string;
  model?: string;
  abortSignal?: AbortSignal;
};

export type NewsContentCleanerOutput = {
  cleanedContent: string;
  isValidArticle: boolean;
};

const modelOutputSchema = z.object({
  isValidArticle: z.boolean(),
  keep: z.array(z.object({ start: z.number().int(), end: z.number().int() })),
});

export type NewsContentCleanerModelOutput = z.infer<typeof modelOutputSchema>;

function resolveContentCleanerModel(override?: string): string {
  return resolveOpenAiModelId(
    override,
    process.env.NEWS_CONTENT_CLEANER_MODEL ??
      process.env.RESEARCH_ARTICLE_SELECTOR_MODEL,
  );
}

const SYSTEM_PROMPT = [
  "You pick out the article text from a scraped news webpage. The page is given as numbered lines (`12| text`). Lines that were entirely a link start with [link].",
  "",
  "Return `keep`: the line ranges (start and end, both included) that belong to the page's main article. Your answer is used to copy those lines exactly, so you never write article text yourself.",
  "",
  "Keep every line of the main article: headline, subtitle, publication or update date, all body paragraphs, subheadings, quotes, figures, tables, and lists that are part of the article. On a live blog, keep every update.",
  "The article often continues after an interruption. Read to the last line, and return a new range for each part that continues.",
  "",
  "Leave out:",
  "- menus, category lists, headers, footers, search boxes, login, subscription and cookie notices",
  "- ads, sponsored items, app, newsletter, WhatsApp and social-media prompts, share buttons",
  "- links to or teasers of other stories, including single lines in the middle of the article (Also Read, Related Stories, Must Read, a [link] line with another headline)",
  "- market widgets, stock quotes, price tickers and video players that are not part of the article",
  "- photo credits, author bios, tags, comments, error messages",
  "- a second, different article further down the page",
  "",
  "Do not leave out real news because it sounds promotional, such as a company launching a product.",
  "",
  "Set isValidArticle to false and keep to an empty list when the page has no single article: search, category, tag, author, topic, listing and home pages, pages with only links or ads, or pages with no article body.",
].join("\n");

/** Turns the model's line ranges into article text. */
export function applyCleanerSelection(
  content: string,
  selection: NewsContentCleanerModelOutput,
): NewsContentCleanerOutput {
  const cleanedContent = selection.isValidArticle
    ? joinKeptLines(splitArticleLines(content), selection.keep)
    : "";
  return { cleanedContent, isValidArticle: cleanedContent.length > 0 };
}

export async function runNewsContentCleanerWith(
  params: NewsContentCleanerParams,
  deps: { generate: typeof aiClient.generate; cache: ToolCallCacheStore },
): Promise<NewsContentCleanerOutput & { model: string }> {
  const model = resolveContentCleanerModel(params.model);
  const lines = splitArticleLines(params.content);
  if (lines.length === 0) {
    return { cleanedContent: "", isValidArticle: false, model };
  }

  const key = callToolCacheKey(CACHE_TOOL, {
    version: PROMPT_VERSION,
    model,
    content: params.content,
  });
  try {
    const cached = modelOutputSchema.safeParse(await deps.cache.get(key, new Date()));
    if (cached.success) {
      return { ...applyCleanerSelection(params.content, cached.data), model };
    }
  } catch (error) {
    console.warn("[contentCleaner] cache read failed", error);
  }

  const numbered = numberArticleLines(lines, MAX_NUMBERED_CHARS);
  const selection = await deps.generate({
    model,
    system: SYSTEM_PROMPT,
    prompt: `Page (${numbered.lineCount} lines):\n${numbered.text}`,
    schemaName: "NewsContentCleanerOutput",
    schemaDescription:
      "Line ranges of the main article; isValidArticle false when the page has no single article.",
    output: modelOutputSchema,
    temperature: 0,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    abortSignal: params.abortSignal,
  });

  try {
    await deps.cache.set(key, CACHE_TOOL, selection, new Date(Date.now() + CACHE_TTL_MS));
  } catch (error) {
    console.warn("[contentCleaner] cache write failed", error);
  }
  return { ...applyCleanerSelection(params.content, selection), model };
}

/** Clean one scraped article body for the news synthesizer. */
async function runNewsContentCleanerAgentUntraced(
  params: NewsContentCleanerParams,
): Promise<NewsContentCleanerOutput & { model: string }> {
  return runNewsContentCleanerWith(params, {
    generate: aiClient.generate.bind(aiClient),
    cache: prismaToolCallCache,
  });
}

export const runNewsContentCleanerAgent = agent("news.contentCleaner", runNewsContentCleanerAgentUntraced);
