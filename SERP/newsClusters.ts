type Row = Record<string, unknown>;

const isRow = (value: unknown): value is Row => value != null && typeof value === "object";

function outlet(row: Row): string | null {
  const name = isRow(row.source) ? row.source.name : row.source;
  if (typeof name === "string" && name.trim()) {
    return name.trim().toLowerCase();
  }
  return URL.canParse(String(row.link)) ? new URL(String(row.link)).hostname : null;
}

/**
 * Google News groups a widely covered event into one row with no link of its own:
 * its articles sit under `highlight` and `stories`. This lifts them out, so the
 * biggest stories are not lost. Each event's lead article keeps its place and gets
 * `coverage`, the number of outlets; the other articles follow all the leads, so
 * one event cannot crowd out the rest. `event`, the lead's link, still says which
 * articles belong together.
 */
export function unpackNewsClusters(payload: unknown): unknown {
  if (!isRow(payload) || !Array.isArray(payload.news_results)) {
    return payload;
  }
  const leads: unknown[] = [];
  const others: unknown[] = [];
  for (const row of payload.news_results as unknown[]) {
    if (!isRow(row) || row.link) {
      leads.push(row);
      continue;
    }
    const seen = new Set<unknown>();
    const articles = [row.highlight, ...(Array.isArray(row.stories) ? row.stories : [])].filter(
      (article): article is Row => {
        if (!isRow(article) || !article.link || seen.has(article.link)) {
          return false;
        }
        seen.add(article.link);
        return true;
      },
    );
    const [lead, ...rest] = articles;
    if (lead) {
      const event = lead.link;
      leads.push({ ...lead, event, coverage: new Set(articles.map(outlet)).size });
      others.push(...rest.map((article) => ({ ...article, event })));
    }
  }
  return { ...payload, news_results: [...leads, ...others] };
}
