/**
 * Splits scraped page markdown into numbered lines so an agent can answer with
 * the line ranges to keep instead of re-typing the article. Kept text is copied
 * from the page, so wording, numbers and quotes cannot change.
 */

export type ArticleLine = {
  text: string;
  /** The whole line was link text (menus, related stories, share buttons). */
  isLink: boolean;
  /** A blank line came before this one. */
  gapBefore: boolean;
  /** Continues the previous line (an over-long paragraph split at a sentence). */
  continuesPrevious: boolean;
};

export type LineRange = { start: number; end: number };

const LONG_LINE_CHARS = 1_200;
const SPLIT_TARGET_CHARS = 600;

const LINK_START = "\u0002";
const LINK_END = "\u0003";
const LINK_TARGET = String.raw`\((?:[^()\n]|\([^()\n]*\)){0,4000}\)`;
const IMAGE_PATTERN = new RegExp(String.raw`!\[[^\]]{0,2000}\]${LINK_TARGET}`, "g");
const LINK_PATTERN = new RegExp(
  String.raw`\[((?:[^\[\]]|\[[^\[\]]{0,500}\]){0,4000})\]${LINK_TARGET}`,
  "g",
);

/** Drop images and link targets; mark what used to be link text. */
function unwrapLinks(markdown: string): string {
  return markdown
    .replaceAll(LINK_START, "")
    .replaceAll(LINK_END, "")
    .replace(IMAGE_PATTERN, "")
    .replace(LINK_PATTERN, (_match, label: string) => `${LINK_START}${label}${LINK_END}`);
}

function splitLongLine(text: string): string[] {
  if (text.length <= LONG_LINE_CHARS || text.startsWith("|")) {
    return [text];
  }
  const parts: string[] = [];
  let current = "";
  for (const sentence of text.split(/(?<=[.!?।]["'”’)\]]{0,2})\s+/)) {
    if (current && current.length + sentence.length > SPLIT_TARGET_CHARS) {
      parts.push(current);
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current) {
    parts.push(current);
  }
  return parts;
}

export function splitArticleLines(markdown: string): ArticleLine[] {
  const lines: ArticleLine[] = [];
  let insideLink = false;
  let gapBefore = false;

  for (const rawLine of unwrapLinks(markdown).split(/\r?\n/)) {
    let text = "";
    let outsideLink = "";
    let hasLink = insideLink;
    for (const char of rawLine) {
      if (char === LINK_START) {
        insideLink = true;
        hasLink = true;
      } else if (char === LINK_END) {
        insideLink = false;
      } else {
        text += char;
        if (!insideLink) {
          outsideLink += char;
        }
      }
    }
    // Firecrawl ends lines inside link cards with a backslash.
    text = text.replace(/\\+\s*$/, "").trim();
    if (!/[\p{L}\p{N}]/u.test(text) && !text.startsWith("|")) {
      gapBefore = true;
      continue;
    }
    const isLink = hasLink && !/[\p{L}\p{N}]/u.test(outsideLink);
    splitLongLine(text).forEach((part, index) => {
      lines.push({
        text: part,
        isLink,
        gapBefore: index === 0 && gapBefore,
        continuesPrevious: index > 0,
      });
    });
    gapBefore = false;
  }
  return lines;
}

/** One `12| text` row per line, stopping before `maxChars`. */
export function numberArticleLines(
  lines: readonly ArticleLine[],
  maxChars: number,
): { text: string; lineCount: number } {
  const rows: string[] = [];
  let used = 0;
  for (const [index, line] of lines.entries()) {
    const row = `${index + 1}| ${line.isLink ? "[link] " : ""}${line.text}`;
    if (used + row.length + 1 > maxChars) {
      break;
    }
    rows.push(row);
    used += row.length + 1;
  }
  return { text: rows.join("\n"), lineCount: rows.length };
}

/** Text of the kept lines (1-based, inclusive ranges; any order, may overlap). */
export function joinKeptLines(
  lines: readonly ArticleLine[],
  ranges: readonly LineRange[],
): string {
  const keep = new Set<number>();
  for (const range of ranges) {
    const start = Math.max(1, Math.min(range.start, range.end));
    const end = Math.min(lines.length, Math.max(range.start, range.end));
    for (let line = start; line <= end; line += 1) {
      keep.add(line - 1);
    }
  }

  let output = "";
  let previous = -1;
  for (const index of [...keep].sort((a, b) => a - b)) {
    const line = lines[index]!;
    if (output) {
      const adjacent = index === previous + 1;
      output += !adjacent || line.gapBefore ? "\n\n" : line.continuesPrevious ? " " : "\n";
    }
    output += line.text;
    previous = index;
  }
  return output;
}
