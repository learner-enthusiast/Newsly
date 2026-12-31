import type { StoryEvidenceOutput } from "@/Agents/news/StoryEvidenceAgent";
import { isQuoteFrom, plainText } from "@/services/evidence/evidenceText";

export type VerifiedClaim = {
  position: number;
  sentence: string;
  sourceId: string;
  quote: string;
  stance: "supports" | "contradicts";
};

/** Keeps only sentences that are in the story and quotes that are in their source. */
export function verifyEvidence(
  storyText: string,
  sources: Array<{ id: string; text: string }>,
  output: StoryEvidenceOutput,
): VerifiedClaim[] {
  const claims = output.claims
    .map((claim) => ({ ...claim, sentence: plainText(claim.sentence) }))
    .map((claim) => ({ ...claim, at: storyText.indexOf(claim.sentence) }))
    .filter((claim) => claim.sentence && claim.at >= 0)
    .sort((a, b) => a.at - b.at);

  const seen = new Set<string>();
  const verified: VerifiedClaim[] = [];
  claims.forEach((claim, position) => {
    for (const evidence of claim.evidence) {
      const source = sources[evidence.sourceNumber - 1];
      const key = `${claim.sentence}\n${source?.id}`;
      if (!source || seen.has(key) || !isQuoteFrom(evidence.quote, source.text)) {
        continue;
      }
      seen.add(key);
      verified.push({
        position,
        sentence: claim.sentence,
        sourceId: source.id,
        quote: plainText(evidence.quote),
        stance: evidence.stance,
      });
    }
  });
  return verified;
}
