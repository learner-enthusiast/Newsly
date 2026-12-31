/** Reads the parts of a search answer that used to be thrown away. */

import type {
  ChatExtras,
  CoverageOutlet,
  KnowledgeCard,
  StoryExtras,
} from "@/services/searchExtras/searchExtrasTypes";

const MAX_QUESTIONS = 4;
const MAX_STORY_QUESTIONS = 3;
const MAX_IDEAS = 8;
const MAX_FACTS = 6;
const MAX_OUTLETS = 12;
const MAX_TEXT = 160;
const MAX_FACT_TEXT = 120;

type Row = Record<string, unknown>;

function isRow(value: unknown): value is Row {
  return value != null && typeof value === "object" && !Array.isArray(value);
}

function rows(payload: unknown, key: string): Row[] {
  const list = isRow(payload) ? payload[key] : null;
  return Array.isArray(list) ? list.filter(isRow) : [];
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function webUrl(value: unknown): string | null {
  const url = text(value);
  return url && /^https?:\/\//.test(url) ? url : null;
}

/** First wording wins; case does not make two entries different. */
function unique(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.toLowerCase();
    return seen.has(key) ? false : seen.add(key);
  });
}

/** "People also ask" questions. */
export function relatedQuestions(payloads: unknown[]): string[] {
  return unique(
    payloads
      .flatMap((payload) => rows(payload, "related_questions"))
      .flatMap((row) => text(row.question) ?? [])
      .filter((question) => question.length <= MAX_TEXT),
  );
}

/** Words too common in news searches to say what they are about. */
const GENERIC_WORDS = new Set(
  (
    "about after also and are been best breaking can channel could does english from have headlines " +
    "hindi how india indian into latest live more most new news now paper pdf recent should than " +
    "that the their there these they this today update updates was website week were what when where " +
    "which who why will with would year yesterday"
  ).split(" "),
);

function topicWords(value: string): Set<string> {
  return new Set(
    (value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(
      (word) => word.length > 2 && !GENERIC_WORDS.has(word) && !/^(19|20)\d\d$/.test(word),
    ),
  );
}

/** Related searches that go somewhere the original search did not. */
export function briefingIdeas(payloads: unknown[]): string[] {
  const seen = new Set<string>();
  const ideas = payloads.flatMap((payload) => {
    const parameters = isRow(payload) ? payload.search_parameters : null;
    const asked = topicWords((isRow(parameters) && text(parameters.q)) || "");
    return rows(payload, "related_searches").flatMap((row) => {
      const query = text(row.query);
      const words = [...topicWords(query ?? "")];
      // "RBI vacancy" and "RBI vacancy 2026" are one idea. A single word is too vague.
      const key = words.toSorted().join(" ");
      if (
        !query ||
        query.length > MAX_TEXT ||
        words.length < 2 ||
        seen.has(key) ||
        !words.some((word) => !asked.has(word))
      ) {
        return [];
      }
      seen.add(key);
      return [query];
    });
  });
  return ideas.slice(0, MAX_IDEAS);
}

const CARD_KEYS_WITHOUT_FACTS = new Set([
  "title",
  "type",
  "entity_type",
  "kgmid",
  "description",
  "website",
  "image",
  "thumbnail",
]);

/** Google's panel about the person, company or place that was searched for. */
export function knowledgeCard(payloads: unknown[]): KnowledgeCard | null {
  for (const payload of payloads) {
    const graph = isRow(payload) ? payload.knowledge_graph : null;
    const title = isRow(graph) ? text(graph.title) : null;
    if (!isRow(graph) || !title) {
      continue;
    }
    const facts = Object.entries(graph).flatMap(([key, value]) => {
      const fact = text(value);
      return fact &&
        fact.length <= MAX_FACT_TEXT &&
        !CARD_KEYS_WITHOUT_FACTS.has(key) &&
        !/link|url|token|_id$/i.test(key) &&
        !/^https?:/.test(fact)
        ? [{ label: factLabel(key), value: fact }]
        : [];
    });
    const description = text(graph.description);
    if (!description && facts.length === 0) {
      continue;
    }
    const source = isRow(graph.source) ? graph.source : {};
    return {
      title,
      type: text(graph.type),
      description,
      sourceName: text(source.name),
      sourceUrl: webUrl(source.link),
      facts: facts.slice(0, MAX_FACTS),
    };
  }
  return null;
}

function factLabel(key: string): string {
  const words = key.replaceAll("_", " ").trim();
  return words.length <= 3 ? words.toUpperCase() : words[0]!.toUpperCase() + words.slice(1);
}

/** Null when the search brought nothing worth saving. */
export function chatExtras(payloads: unknown[]): ChatExtras | null {
  const questions = relatedQuestions(payloads).slice(0, MAX_QUESTIONS);
  const card = knowledgeCard(payloads);
  return questions.length > 0 || card ? { questions, card } : null;
}

/** Articles Google News grouped as one event. */
export type NewsEvent = CoverageOutlet[];

/** Ignores tracking parameters and "www.". */
function urlKey(raw: string): string {
  if (!URL.canParse(raw)) {
    return raw;
  }
  const { hostname, pathname } = new URL(raw);
  return `${hostname.replace(/^www\./, "")}${pathname.replace(/\/$/, "")}`.toLowerCase();
}

/** Events with several outlets, from payloads that went through `unpackNewsClusters`. */
export function newsEvents(payloads: unknown[]): NewsEvent[] {
  return payloads.flatMap((payload) => {
    const events = new Map<string, NewsEvent>();
    for (const row of rows(payload, "news_results")) {
      const event = text(row.event);
      const url = webUrl(row.link);
      const title = text(row.title);
      const source = isRow(row.source) ? row.source : { name: row.source };
      const name = text(source.name);
      if (!event || !url || !title || !name) {
        continue;
      }
      const published = Date.parse(text(row.iso_date) ?? "");
      const articles = events.get(event) ?? [];
      articles.push({
        name,
        title,
        url,
        icon: webUrl(source.icon),
        publishedAt: Number.isNaN(published) ? null : new Date(published).toISOString(),
      });
      events.set(event, articles);
    }
    return [...events.values()].filter((articles) => articles.length > 1);
  });
}

function byTime(a: CoverageOutlet, b: CoverageOutlet): number {
  // Undated articles go last.
  return (a.publishedAt ?? "9").localeCompare(b.publishedAt ?? "9");
}

/** Every outlet that reported the story's event, with its earliest article. */
export function storyCoverage(sourceUrls: string[], events: NewsEvent[]): CoverageOutlet[] {
  const own = new Set(sourceUrls.map(urlKey));
  const outlets = new Map<string, CoverageOutlet>();
  for (const article of events
    .filter((event) => event.some((row) => own.has(urlKey(row.url))))
    .flat()
    .sort(byTime)) {
    const key = article.name.toLowerCase();
    if (!outlets.has(key)) {
      outlets.set(key, article);
    }
  }
  return outlets.size > 1 ? [...outlets.values()].slice(0, MAX_OUTLETS) : [];
}

/** Questions that share at least two topic words with the story. */
export function storyQuestions(storyText: string, questions: string[]): string[] {
  const words = topicWords(storyText);
  return questions
    .map((question) => ({
      question,
      shared: [...topicWords(question)].filter((word) => words.has(word)).length,
    }))
    .filter((row) => row.shared >= 2)
    .sort((a, b) => b.shared - a.shared)
    .slice(0, MAX_STORY_QUESTIONS)
    .map((row) => row.question);
}

export function storyExtras(
  story: { title: string; summary: string; sourceUrls: string[] },
  found: { events?: NewsEvent[]; questions?: string[] },
): StoryExtras | null {
  const coverage = storyCoverage(story.sourceUrls, found.events ?? []);
  const questions = storyQuestions(`${story.title} ${story.summary}`, found.questions ?? []);
  return coverage.length > 0 || questions.length > 0 ? { coverage, questions } : null;
}
