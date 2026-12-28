/** Text-overlap scoring for cleaned articles against a reference article body. */

function words(text: string): string[] {
  return (
    text
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+(?:[.,][\p{N}]+)*/gu) ?? []
  );
}

function trigrams(tokens: string[]): Set<string> {
  const grams = new Set<string>();
  for (let index = 0; index + 2 < tokens.length; index += 1) {
    grams.add(tokens.slice(index, index + 3).join(" "));
  }
  return grams;
}

function share(part: Set<string>, whole: Set<string>): number {
  if (part.size === 0) {
    return 1;
  }
  let hits = 0;
  for (const gram of part) {
    hits += whole.has(gram) ? 1 : 0;
  }
  return hits / part.size;
}

const numbersIn = (text: string) =>
  new Set(words(text).filter((word) => /\p{N}/u.test(word)));

export type CleanScore = {
  /** Share of the reference article that survived. */
  kept: number;
  /** Share of reference numbers that survived. */
  numbersKept: number;
  /** Share of the output that is not in the reference article. */
  noise: number;
  /** Output wording that is not on the page at all. */
  notOnPage: number;
};

export function scoreCleaned(input: {
  output: string;
  reference: string;
  page: string;
}): CleanScore {
  const output = trigrams(words(input.output));
  const reference = trigrams(words(input.reference));
  return {
    kept: share(reference, output),
    numbersKept: share(numbersIn(input.reference), numbersIn(input.output)),
    noise: 1 - share(output, reference),
    notOnPage: 1 - share(output, trigrams(words(input.page))),
  };
}
