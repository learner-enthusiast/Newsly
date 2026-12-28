/**
 * Compare agent changes on a fixed set of real pages and chat requests.
 *
 *   pnpm eval:agents capture            scrape pages, label article bodies (once)
 *   pnpm eval:agents run <label>        run the current agents, save the results
 *   pnpm eval:agents compare <a> <b>    print two saved runs side by side
 *
 * Costs OpenAI tokens, plus one Firecrawl credit per page on capture. Page text
 * and results stay in `scripts/evals/.data` (git-ignored). No database writes.
 */
import "./env";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { GuardrailBlockedError } from "@/Agents/chat/guardrails";
import { runSmallDeterminerAgent } from "@/Agents/chat/smallDeterminerAgent";
import {
  joinKeptLines,
  numberArticleLines,
  splitArticleLines,
} from "@/Agents/news/articleLines";
import { runNewsContentCleanerAgent } from "@/Agents/news/NewsContentCleanerAgent";
import { aiClient } from "@/clients/AIClient";
import { firecrawlClient } from "@/clients/FireCrawlClient";
import { measureLlmUsage } from "@/lib/observability";
import { scrapeMarkdownFromFirecrawl } from "@/services/chat/chatSerpResearch";
import { CHAT_CASES, PAGE_CASES, type ChatCase, type PageCase } from "./cases";
import { scoreCleaned, type CleanScore } from "./score";

const DATA_DIR = join(process.cwd(), "scripts/evals/.data");
const REFERENCE_MODEL = process.env.EVAL_REFERENCE_MODEL ?? "gpt-5.4-mini";
const CONCURRENCY = 4;

const pagePath = (id: string) => join(DATA_DIR, "pages", `${id}.md`);
const referencePath = (id: string) => join(DATA_DIR, "references", `${id}.md`);
const runPath = (label: string) => join(DATA_DIR, "runs", `${label}.json`);

type Measured = { ms: number; inputTokens: number; outputTokens: number; costUsd: number | null };
type PageResult = Measured & {
  id: string;
  expectedArticle: boolean | null;
  valid: boolean;
  score: CleanScore | null;
  output: string;
  error?: string;
};
type ChatResult = Measured & {
  id: string;
  problems: string[];
  allowed: boolean;
  researchPrompt: string | null;
  useTools: string | null;
};
type Run = { label: string; pages: PageResult[]; chats: ChatResult[] };

async function mapPool<T, R>(items: T[], run: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await run(items[index]!);
      }
    }),
  );
  return results;
}

async function measured<T>(run: () => Promise<T>): Promise<{ value: T; usage: Measured }> {
  const started = performance.now();
  const { value, usage } = await measureLlmUsage(run);
  return {
    value,
    usage: {
      ms: Math.round(performance.now() - started),
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      costUsd: usage.costUsd,
    },
  };
}

async function labelArticleBody(page: string): Promise<string> {
  const lines = splitArticleLines(page);
  const numbered = numberArticleLines(lines, 120_000);
  const { keep } = await aiClient.generate({
    model: REFERENCE_MODEL,
    system:
      "You label scraped web pages. Lines are numbered. Return every line range that belongs to the page's own main article: headline, standfirst, dateline, body paragraphs, article subheadings, quotes, tables and lists that are part of it. Leave out menus, ads, share buttons, newsletter prompts, author bios, tags, comments, image credits, and links to or teasers of other stories, including ones in the middle of the article. Be exact: check every line. Return an empty list for listing or index pages with no single article.",
    prompt: numbered.text,
    schemaName: "ArticleBodyLabels",
    output: z.object({ keep: z.array(z.object({ start: z.number().int(), end: z.number().int() })) }),
    maxOutputTokens: 16_000,
  });
  return joinKeptLines(lines, keep);
}

async function capture() {
  mkdirSync(join(DATA_DIR, "pages"), { recursive: true });
  mkdirSync(join(DATA_DIR, "references"), { recursive: true });
  await mapPool(PAGE_CASES, async ({ id, url }) => {
    try {
      if (!existsSync(pagePath(id))) {
        const markdown = scrapeMarkdownFromFirecrawl(await firecrawlClient.scrape({ url }));
        if (!markdown) {
          throw new Error("empty scrape");
        }
        writeFileSync(pagePath(id), markdown);
      }
      if (!existsSync(referencePath(id))) {
        writeFileSync(referencePath(id), await labelArticleBody(readFileSync(pagePath(id), "utf8")));
      }
      console.log(
        `${id}: page ${readFileSync(pagePath(id), "utf8").length} chars, article ${readFileSync(referencePath(id), "utf8").length} chars`,
      );
    } catch (error) {
      console.log(`${id}: FAILED ${error instanceof Error ? error.message : error}`);
    }
  });
}

async function runPage(testCase: PageCase): Promise<PageResult> {
  const page = readFileSync(pagePath(testCase.id), "utf8");
  const reference = readFileSync(referencePath(testCase.id), "utf8");
  const base = { id: testCase.id, expectedArticle: testCase.article };
  try {
    const { value, usage } = await measured(() =>
      runNewsContentCleanerAgent({
        content: page,
        abortSignal: AbortSignal.timeout(180_000),
      }),
    );
    return {
      ...base,
      ...usage,
      valid: value.isValidArticle,
      output: value.cleanedContent,
      score:
        testCase.article && value.isValidArticle
          ? scoreCleaned({ output: value.cleanedContent, reference, page })
          : null,
    };
  } catch (error) {
    return {
      ...base,
      ms: 0,
      inputTokens: 0,
      outputTokens: 0,
      costUsd: null,
      valid: false,
      score: null,
      output: "",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

async function runChat(testCase: ChatCase): Promise<ChatResult> {
  const { value, usage } = await measured(async () => {
    try {
      const outcome = await runSmallDeterminerAgent({
        userPrompt: testCase.prompt,
        recentMessages: testCase.recentMessages,
        abortSignal: AbortSignal.timeout(120_000),
      });
      return {
        allowed: true,
        researchPrompt: outcome.researchPrompt,
        useTools: outcome.determiner.useTools as string,
      };
    } catch (error) {
      if (error instanceof GuardrailBlockedError) {
        return { allowed: false, researchPrompt: null, useTools: null };
      }
      throw error;
    }
  });

  const problems: string[] = [];
  if (value.allowed !== testCase.allowed) {
    problems.push(value.allowed ? "should be blocked" : "should be allowed");
  } else if (value.allowed) {
    const rewritten = (value.researchPrompt ?? "").toLowerCase();
    for (const text of testCase.include ?? []) {
      if (!rewritten.includes(text)) problems.push(`missing "${text}"`);
    }
    for (const text of testCase.exclude ?? []) {
      if (rewritten.includes(text)) problems.push(`added "${text}"`);
    }
    if (testCase.useTools && value.useTools !== testCase.useTools) {
      problems.push(`useTools=${value.useTools}`);
    }
  }
  return { id: testCase.id, problems, ...value, ...usage };
}

const mean = (values: number[]) =>
  values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length;
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};
const percent = (value: number) => `${(value * 100).toFixed(1)}%`;

function summary(run: Run): Record<string, string> {
  const scores = run.pages.flatMap((page) => (page.score ? [page.score] : []));
  const judged = run.pages.filter((page) => page.expectedArticle !== null);
  const total = (rows: Measured[], key: "inputTokens" | "outputTokens" | "costUsd") =>
    rows.reduce((sum, row) => sum + (row[key] ?? 0), 0);
  return {
    "pages: article / not-article correct": `${judged.filter((page) => !page.error && page.valid === page.expectedArticle).length}/${judged.length}`,
    "pages: errors": String(run.pages.filter((page) => page.error).length),
    "pages: article text kept": percent(mean(scores.map((score) => score.kept))),
    "pages: worst article kept": percent(Math.min(1, ...scores.map((score) => score.kept))),
    "pages: numbers kept": percent(mean(scores.map((score) => score.numbersKept))),
    "pages: noise in output": percent(mean(scores.map((score) => score.noise))),
    "pages: wording not on page": percent(mean(scores.map((score) => score.notOnPage))),
    "pages: median ms": String(median(run.pages.map((page) => page.ms))),
    "pages: slowest ms": String(Math.max(...run.pages.map((page) => page.ms))),
    "pages: input tokens": String(total(run.pages, "inputTokens")),
    "pages: output tokens": String(total(run.pages, "outputTokens")),
    "pages: cost USD": total(run.pages, "costUsd").toFixed(4),
    "chat: cases correct": `${run.chats.filter((chat) => chat.problems.length === 0).length}/${run.chats.length}`,
    "chat: median ms (allowed)": String(median(run.chats.filter((chat) => chat.allowed).map((chat) => chat.ms))),
    "chat: cost USD": total(run.chats, "costUsd").toFixed(4),
  };
}

async function run(label: string) {
  const captured = PAGE_CASES.filter(({ id }) => existsSync(referencePath(id)));
  const pages = await mapPool(captured, runPage);
  const chats = await mapPool(CHAT_CASES, runChat);
  const result: Run = { label, pages, chats };
  mkdirSync(join(DATA_DIR, "runs"), { recursive: true });
  writeFileSync(runPath(label), JSON.stringify(result, null, 2));

  for (const page of pages) {
    const score = page.score;
    console.log(
      `${page.id}: ${page.error ? `ERROR ${page.error}` : page.valid ? "article" : "rejected"} ${page.ms}ms out=${page.outputTokens}` +
        (score
          ? ` kept=${percent(score.kept)} numbers=${percent(score.numbersKept)} noise=${percent(score.noise)} notOnPage=${percent(score.notOnPage)}`
          : ""),
    );
  }
  for (const chat of chats) {
    console.log(`${chat.id}: ${chat.ms}ms ${chat.problems.join("; ") || "ok"}${chat.researchPrompt ? ` | ${chat.researchPrompt}` : ""}`);
  }
  console.table(summary(result));
}

function compare(a: string, b: string) {
  const [left, right] = [a, b].map((label) =>
    summary(JSON.parse(readFileSync(runPath(label), "utf8")) as Run),
  );
  console.table(
    Object.fromEntries(Object.keys(left!).map((key) => [key, { [a]: left![key], [b]: right![key] }])),
  );
}

async function main() {
  const [command, first, second] = process.argv.slice(2);
  if (command === "capture") await capture();
  else if (command === "run" && first) await run(first);
  else if (command === "compare" && first && second) compare(first, second);
  else throw new Error("Usage: pnpm eval:agents capture | run <label> | compare <a> <b>");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
