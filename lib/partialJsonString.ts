/**
 * Value of a string field in JSON that is still being streamed, e.g.
 * `{"markdown":"Hello wo` → `Hello wo`. Null until the field starts.
 */
export function partialJsonStringField(json: string, field: string): string | null {
  const opening = new RegExp(`"${field}"\\s*:\\s*"`).exec(json);
  if (!opening) {
    return null;
  }
  const start = opening.index + opening[0].length;
  let end = start;
  while (end < json.length && json[end] !== '"') {
    if (json[end] !== "\\") {
      end += 1;
      continue;
    }
    const escapeLength = json[end + 1] === "u" ? 6 : 2;
    if (end + escapeLength > json.length) {
      break;
    }
    end += escapeLength;
  }
  try {
    const value = JSON.parse(`"${json.slice(start, end)}"`) as string;
    // Half of an emoji whose second half has not arrived yet.
    return value.replace(/[\uD800-\uDBFF]$/, "");
  } catch {
    return null;
  }
}
