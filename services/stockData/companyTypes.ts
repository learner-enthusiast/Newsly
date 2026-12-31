/** Client-safe company data shapes and wording (no server imports). */

export type CorporateActionKind = "Dividend" | "Bonus" | "Split" | "Rights";

export type CorporateAction = {
  kind: CorporateActionKind;
  /** Ex-date, "YYYY-MM-DD": buyers from this day on do not get it. */
  exDate: string;
  /** Rupees a share, for dividends. */
  amount: number | null;
  ratio: string | null;
};

export type CalendarEntry = CorporateAction & { instrumentKey: string; name: string };

export type ShareHolding = {
  category: string;
  label: string;
  /** Percent of the company. */
  percent: number;
  /** Percentage points since the quarter before; null without one. */
  change: number | null;
};

export type ShareHoldings = { period: string; holdings: ShareHolding[] };

export type KeyRatio = { name: string; company: number; sector: number | null };

export type Peer = {
  instrumentKey: string;
  name: string;
  tradingSymbol: string | null;
  changePercent: number | null;
  priceToEarnings: number | null;
  returnOnEquity: number | null;
};

export type CompanyFacts = {
  description: string | null;
  sourceUrl: string | null;
  facts: Array<{ label: string; value: string }>;
};

export type CompanySnapshot = {
  name: string;
  tradingSymbol: string;
  facts: CompanyFacts | null;
  ratios: KeyRatio[];
  peers: Peer[];
  shareHoldings: ShareHoldings | null;
  /** Newest first. */
  actions: CorporateAction[];
};

export function describeAction(action: CorporateAction): string {
  switch (action.kind) {
    case "Dividend":
      return action.amount == null ? "Dividend" : `Dividend of ₹${action.amount} a share`;
    case "Bonus":
      return action.ratio ? `Bonus shares, ${action.ratio}` : "Bonus shares";
    case "Split":
      return action.ratio ? `Stock split, ${action.ratio}` : "Stock split";
    case "Rights":
      return action.ratio ? `Rights issue, ${action.ratio}` : "Rights issue";
  }
}
