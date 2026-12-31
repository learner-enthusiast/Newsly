import type { PersonalStory } from "@/services/brief/briefTypes";

export type StoryCandidate = Omit<PersonalStory, "reason">;

export type Taste = {
  /** Stories saved or upvoted, minus those downvoted, per lower-case category. */
  categories: Map<string, number>;
  /** Names of followed stocks as listed, for example "HDFC BANK LTD". */
  companies: string[];
};

const LEGAL_SUFFIX = /\b(ltd|limited|corporation|corp|company|co|inc|plc|the)\b\.?/gi;

/** "HDFC BANK LTD" as people write it: "hdfc bank". */
export function spokenName(company: string): string {
  return company.replace(LEGAL_SUFFIX, " ").replace(/\s+/g, " ").trim().toLowerCase();
}

function mentions(text: string, name: string): boolean {
  if (name.length < 3) {
    return false;
  }
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, "iu").test(text);
}

const titleCase = (name: string) =>
  name.replace(/\S+/g, (word) => (word.length <= 4 ? word.toUpperCase() : word[0]!.toUpperCase() + word.slice(1)));

/** `stories` come most important first; taste moves them up or down from there. */
export function rankForReader(stories: StoryCandidate[], taste: Taste, limit: number): PersonalStory[] {
  const names = taste.companies.map(spokenName);
  const strongest = Math.max(1, ...taste.categories.values());
  return stories
    .map((story, index) => {
      const company = names.find((name) => mentions(`${story.title} ${story.summary}`, name));
      const liking = (taste.categories.get(story.category.toLowerCase()) ?? 0) / strongest;
      return {
        story: {
          ...story,
          reason: company
            ? `You follow ${titleCase(company)}`
            : liking > 0
              ? `You like ${story.category} stories`
              : null,
        },
        score: 1 - index / stories.length + Math.max(-1, liking) + (company ? 2 : 0),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ story }) => story);
}
