/** Standard constant for reciprocal rank fusion. */
const K = 60;

/** Merges ranked lists: an item found by both word and meaning beats one found by either. */
export function fuseRankings<T>(lists: T[][], keyOf: (item: T) => string): T[] {
  const scores = new Map<string, { item: T; score: number }>();
  for (const list of lists) {
    list.forEach((item, rank) => {
      const key = keyOf(item);
      const entry = scores.get(key) ?? { item, score: 0 };
      entry.score += 1 / (K + rank + 1);
      scores.set(key, entry);
    });
  }
  return [...scores.values()].sort((a, b) => b.score - a.score).map((entry) => entry.item);
}

/** Markdown answer from cited sentences. Sentences without a real passage are left out. */
export function citedAnswer(
  sentences: Array<{ text: string; passages: number[] }>,
  hrefs: string[],
): string {
  return sentences
    .map(({ text, passages }) => {
      const links = [...new Set(passages)]
        .filter((number) => hrefs[number - 1])
        .map((number) => `[[${number}]](${hrefs[number - 1]})`);
      return links.length > 0 ? `${text.trim()} ${links.join(" ")}` : "";
    })
    .filter(Boolean)
    .join(" ");
}
