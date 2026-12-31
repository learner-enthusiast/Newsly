export type StoryEvidencePassage = {
  quote: string;
  stance: "supports" | "contradicts";
  source: { title: string; url: string; domain: string };
};

export type StoryEvidenceClaim = {
  sentence: string;
  passages: StoryEvidencePassage[];
};

export type StoryEvidenceBlock = {
  kind: "heading" | "paragraph" | "item";
  segments: Array<{ text: string; claim?: number }>;
};

export type StoryUpdateEntry = {
  id: string;
  createdAt: string;
  reason: string;
  changes: string[];
  previousTitle: string;
  previousSummary: string;
  newSources: Array<{ title: string; url: string; domain: string }>;
};

export type StoryEvidencePayload = {
  claims: StoryEvidenceClaim[];
  blocks: StoryEvidenceBlock[];
  updates: StoryUpdateEntry[];
  /** True when the story has source text that a check could use. */
  canCheck: boolean;
};
