/** Extra details that come with a search, stored as JSON. Client-safe. */
import { z } from "zod";

const webUrl = z.string().regex(/^https?:\/\//);

const outletSchema = z.object({
  name: z.string(),
  title: z.string(),
  url: webUrl,
  icon: webUrl.nullable(),
  /** ISO time, or null when Google gives none. */
  publishedAt: z.string().nullable(),
});
export type CoverageOutlet = z.infer<typeof outletSchema>;

const cardSchema = z.object({
  title: z.string(),
  type: z.string().nullable(),
  description: z.string().nullable(),
  sourceName: z.string().nullable(),
  sourceUrl: webUrl.nullable(),
  facts: z.array(z.object({ label: z.string(), value: z.string() })),
});
export type KnowledgeCard = z.infer<typeof cardSchema>;

export const storyExtrasSchema = z.object({
  /** One article an outlet, earliest first. */
  coverage: z.array(outletSchema),
  questions: z.array(z.string()),
});
export type StoryExtras = z.infer<typeof storyExtrasSchema>;

export const chatExtrasSchema = z.object({
  questions: z.array(z.string()),
  card: cardSchema.nullable(),
});
export type ChatExtras = z.infer<typeof chatExtrasSchema>;

/** Null for rows saved without extras, or in an older shape. */
export function readStoryExtras(value: unknown): StoryExtras | null {
  return storyExtrasSchema.safeParse(value).data ?? null;
}

export function readChatExtras(value: unknown): ChatExtras | null {
  return chatExtrasSchema.safeParse(value).data ?? null;
}
