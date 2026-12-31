/** Turns loosely typed Upstox and Google Finance answers into company data. */

import type {
  CompanyFacts,
  CorporateAction,
  CorporateActionKind,
  KeyRatio,
  ShareHolding,
  ShareHoldings,
} from "@/services/stockData/companyTypes";

const ACTION_KINDS: readonly CorporateActionKind[] = ["Dividend", "Bonus", "Split", "Rights"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const HOLDER_LABELS: Record<string, string> = {
  promoters: "Promoters",
  fii: "Foreign institutions",
  mutual_funds: "Mutual funds",
  other_dii: "Other domestic institutions",
  retail_and_other: "Retail and others",
};

type Row = Record<string, unknown>;

function rows(value: unknown): Row[] {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  return list.filter((row): row is Row => row != null && typeof row === "object");
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function number(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value.replace(/[,%]/g, ""))
        : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** "14 Aug 2025" to "2025-08-14". */
function dayKey(value: unknown): string | null {
  const match = /^(\d{1,2})[ -]([a-z]{3})[a-z]*[ -](\d{4})$/i.exec(text(value) ?? "");
  const month = match ? MONTHS.indexOf(match[2]!.toLowerCase()) : -1;
  return match && month >= 0
    ? `${match[3]}-${String(month + 1).padStart(2, "0")}-${match[1]!.padStart(2, "0")}`
    : null;
}

/** Newest first. Rows without a known kind and a date are left out. */
export function parseCorporateActions(data: unknown): CorporateAction[] {
  return rows(data)
    .flatMap((row) => {
      const kind = ACTION_KINDS.find(
        (known) => known.toLowerCase() === text(row.name)?.toLowerCase(),
      );
      const exDate = dayKey(row.expiry_date);
      return kind && exDate
        ? [{ kind, exDate, amount: number(row.amount), ratio: text(row.ratio) }]
        : [];
    })
    .sort((a, b) => b.exDate.localeCompare(a.exDate));
}

/** Sortable month of "Mar 2026", or 0. */
function periodOrder(period: string): number {
  const match = /^([a-z]{3})[a-z]*[ -](\d{4})$/i.exec(period.trim());
  const month = match ? MONTHS.indexOf(match[1]!.toLowerCase()) : -1;
  return match && month >= 0 ? Number(match[2]) * 12 + month : 0;
}

/** Who owns the company in the newest quarter, and how that changed. */
export function parseShareHoldings(data: unknown): ShareHoldings | null {
  const categories = rows(data).flatMap((row) => {
    const category = text(row.category);
    const history = rows(row.history)
      .flatMap((point) => {
        const period = text(point.period);
        const percent = number(point.value);
        const order = period ? periodOrder(period) : 0;
        return period && percent != null && order > 0 ? [{ period, percent, order }] : [];
      })
      .sort((a, b) => b.order - a.order);
    return category && history.length > 0 ? [{ category, history }] : [];
  });
  const newest = categories
    .map((row) => row.history[0]!)
    .sort((a, b) => b.order - a.order)[0];
  if (!newest) {
    return null;
  }
  return {
    period: newest.period,
    holdings: categories.flatMap(({ category, history }): ShareHolding[] => {
      const [latest, before] = history;
      // A holder missing from the newest filing has no comparable number.
      return latest!.order === newest.order
        ? [
            {
              category,
              label: HOLDER_LABELS[category] ?? category.replaceAll("_", " "),
              percent: round(latest!.percent),
              change: before ? round(latest!.percent - before.percent) : null,
            },
          ]
        : [];
    }),
  };
}

/** Smaller quarterly changes are routine. */
const NOTABLE_POINTS = 1;

/** Retail is what the others leave over, so its change is never the news. */
export function notableHoldingChanges(holdings: ShareHolding[]): ShareHolding[] {
  return holdings.filter(
    (row) =>
      row.category !== "retail_and_other" &&
      row.change != null &&
      Math.abs(row.change) >= NOTABLE_POINTS,
  );
}

export function parseKeyRatios(data: unknown): KeyRatio[] {
  return rows(data).flatMap((row) => {
    const name = text(row.name);
    const company = number(row.company_value);
    return name && company != null ? [{ name, company, sector: number(row.sector_value) }] : [];
  });
}

export function parsePeerKeys(data: unknown, ownIsin: string): string[] {
  const keys = rows(data).flatMap((row) => text(row.instrument_key) ?? []);
  return [...new Set(keys)].filter((key) => !key.endsWith(`|${ownIsin}`));
}

/** The "About" panel of a Google Finance page. */
export function parseCompanyFacts(payload: unknown): CompanyFacts | null {
  const graph = (payload as { knowledge_graph?: { about?: unknown } } | null)?.knowledge_graph;
  const about = rows(graph?.about)[0];
  if (!about) {
    return null;
  }
  const description = (about.description ?? {}) as Row;
  const link = text(description.link);
  const facts = rows(about.info).flatMap((row) => {
    const label = text(row.label);
    const value = text(row.value) ?? (typeof row.value === "number" ? String(row.value) : null);
    // Google repeats names: "A. Person | B. Person | A. Person".
    const names = [...new Set(value?.split(" | "))].join(", ");
    return label && names ? [{ label, value: names }] : [];
  });
  // Later paragraphs are old news and market values.
  const snippet = text(text(description.snippet)?.split("\n")[0]);
  return snippet || facts.length > 0
    ? {
        description: snippet,
        sourceUrl: link && /^https?:\/\//.test(link) ? link : null,
        facts,
      }
    : null;
}
