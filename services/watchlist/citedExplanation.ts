import type { MoveSource } from "@/services/watchlist/watchlistTypes";

/** Keeps the reports that sentences cite, and drops sentences that cite none. */
export function citedExplanation(
  sentences: Array<{ text: string; reports: number[] }>,
  reports: MoveSource[],
): { explanation: string | null; sources: MoveSource[] } {
  const kept = sentences
    .map((sentence) => ({
      text: sentence.text.trim(),
      reports: sentence.reports.filter((number) => reports[number - 1]),
    }))
    .filter((sentence) => sentence.reports.length > 0);
  const cited = [...new Set(kept.flatMap((sentence) => sentence.reports))];
  return {
    explanation: kept.map((sentence) => sentence.text).join(" ") || null,
    sources: cited.map((number) => {
      const { title, url } = reports[number - 1]!;
      return { title, url };
    }),
  };
}
