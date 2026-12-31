import type { StoryEvidenceBlock, StoryEvidenceClaim } from "@/services/evidence/evidenceTypes";

/** Inline Markdown to the text a reader sees. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Same text for comparison: quotes, dashes, case and spacing do not matter. */
export function comparable(text: string): string {
  return plainText(text)
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const MIN_QUOTE_CHARS = 12;

/** A quote counts only when the source really contains it. */
export function isQuoteFrom(quote: string, sourceText: string): boolean {
  const needle = comparable(quote);
  return needle.length >= MIN_QUOTE_CHARS && comparable(sourceText).includes(needle);
}

type Block = { kind: StoryEvidenceBlock["kind"]; text: string };

function storyBlocks(markdown: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    const text = plainText(paragraph.join(" "));
    if (text) {
      blocks.push({ kind: "paragraph", text });
    }
    paragraph = [];
  };
  for (const line of markdown.split(/\r?\n/)) {
    const heading = /^\s*#{1,6}\s+(.+)$/.exec(line);
    const item = /^\s*(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line);
    if (heading || item || !line.trim()) {
      flush();
      const text = plainText(heading?.[1] ?? item?.[1] ?? "");
      if (text) {
        blocks.push({ kind: heading ? "heading" : "item", text });
      }
    } else {
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

/** Story text a claim may quote: Markdown removed, one line per block. */
export function storyPlainText(markdown: string): string {
  return storyBlocks(markdown)
    .map((block) => block.text)
    .join("\n");
}

/** Splits the story into blocks whose segments point at the claim they belong to. */
export function buildEvidenceBlocks(
  markdown: string,
  claims: Pick<StoryEvidenceClaim, "sentence">[],
): StoryEvidenceBlock[] {
  return storyBlocks(markdown).map(({ kind, text }) => {
    const ranges = claims
      .map((claim, index) => ({ index, start: text.indexOf(claim.sentence), claim }))
      .filter((range) => range.start >= 0)
      .sort((a, b) => a.start - b.start);
    const segments: StoryEvidenceBlock["segments"] = [];
    let at = 0;
    for (const { index, start, claim } of ranges) {
      if (start < at) {
        continue;
      }
      if (start > at) {
        segments.push({ text: text.slice(at, start) });
      }
      segments.push({ text: claim.sentence, claim: index });
      at = start + claim.sentence.length;
    }
    if (at < text.length) {
      segments.push({ text: text.slice(at) });
    }
    return { kind, segments };
  });
}
