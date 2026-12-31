import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ToolCallCacheStore } from "@/clients/callTool";
import { describeAction } from "./companyTypes";
import {
  parseCompanyFacts,
  parseCorporateActions,
  parseKeyRatios,
  parsePeerKeys,
  parseShareHoldings,
} from "./parseCompanyData";
import { sharedFundamentals, sharedInstrumentCall } from "./sharedStockData";

describe("parseCorporateActions", () => {
  it("reads kinds, dates and amounts, newest first", () => {
    const actions = parseCorporateActions([
      { name: "Dividend", expiry_date: "14 Aug 2025", amount: 5.5, ratio: null },
      { name: "split", expiry_date: "2 Jan 2026", amount: null, ratio: "1:5" },
      { name: "Buyback", expiry_date: "2 Jan 2026" },
      { name: "Bonus", expiry_date: "soon", ratio: "1:1" },
    ]);
    assert.deepEqual(actions, [
      { kind: "Split", exDate: "2026-01-02", amount: null, ratio: "1:5" },
      { kind: "Dividend", exDate: "2025-08-14", amount: 5.5, ratio: null },
    ]);
    assert.deepEqual(actions.map(describeAction), [
      "Stock split, 1:5",
      "Dividend of ₹5.5 a share",
    ]);
  });

  it("accepts a single action and nothing at all", () => {
    assert.equal(parseCorporateActions({ name: "Rights", expiry_date: "01 Mar 2026" }).length, 1);
    assert.deepEqual(parseCorporateActions(undefined), []);
  });
});

describe("parseShareHoldings", () => {
  it("compares the newest quarter with the one before, in any order", () => {
    assert.deepEqual(
      parseShareHoldings([
        {
          category: "promoters",
          history: [
            { period: "Dec 2025", value: 50.1 },
            { period: "Mar 2026", value: 48.05 },
          ],
        },
        { category: "fii", history: [{ period: "Mar 2026", value: 20 }] },
        { category: "mutual_funds", history: [{ period: "Dec 2025", value: 9 }] },
      ]),
      {
        period: "Mar 2026",
        holdings: [
          { category: "promoters", label: "Promoters", percent: 48.05, change: -2.05 },
          { category: "fii", label: "Foreign institutions", percent: 20, change: null },
        ],
      },
    );
    assert.equal(parseShareHoldings([]), null);
  });
});

describe("ratios, peers and facts", () => {
  it("reads numbers from text and skips blanks", () => {
    assert.deepEqual(
      parseKeyRatios([
        { name: "P/E", company_value: "1,020.15", sector_value: "12.46" },
        { name: "ROE", company_value: "-" },
        { name: "ROA", company_value: "2.1%", sector_value: "" },
      ]),
      [
        { name: "P/E", company: 1020.15, sector: 12.46 },
        { name: "ROA", company: 2.1, sector: null },
      ],
    );
  });

  it("leaves the company itself out of its peers", () => {
    assert.deepEqual(
      parsePeerKeys(
        [{ instrument_key: "NSE_EQ|A" }, { instrument_key: "NSE_EQ|B" }, { instrument_key: "NSE_EQ|B" }],
        "A",
      ),
      ["NSE_EQ|B"],
    );
  });

  it("reads the About panel and drops unsafe links", () => {
    const payload = (link: string) => ({
      knowledge_graph: {
        about: [
          {
            description: { snippet: "A bank.\nWorth more in 2023.", link },
            info: [{ label: "CEO", value: "A. Person | B. Person | A. Person" }, { label: "Founded" }],
          },
        ],
      },
    });
    assert.deepEqual(parseCompanyFacts(payload("https://example.com/bank")), {
      description: "A bank.",
      sourceUrl: "https://example.com/bank",
      facts: [{ label: "CEO", value: "A. Person, B. Person" }],
    });
    assert.equal(parseCompanyFacts(payload("javascript:alert(1)"))?.sourceUrl, null);
    assert.equal(parseCompanyFacts({}), null);
  });
});

function memoryCache(): ToolCallCacheStore {
  const values = new Map<string, unknown>();
  return {
    get: async (key) => values.get(key),
    set: async (key, _tool, value) => void values.set(key, value),
  };
}

describe("shared stock data", () => {
  it("fetches a company once, for a watchlist and a report alike", async () => {
    const cache = memoryCache();
    let calls = 0;
    const run = async () => ({ status: "success", data: ++calls });
    await sharedFundamentals("getKeyRatios", "ine040a01034", run, cache);
    const again = await sharedInstrumentCall({
      tool: "getKeyRatios",
      isin: "INE040A01034",
      params: { instrumentKey: "NSE_EQ|INE040A01034" },
      run,
      cache,
    });
    assert.deepEqual(again, { status: "success", data: 1 });
  });

  it("does not share live last-price calls or calls without an ISIN", async () => {
    let calls = 0;
    const run = async () => ({ status: "success", data: ++calls });
    const cache = memoryCache();
    for (const tool of ["getLtpQuotes", "getKeyRatios"] as const) {
      await sharedInstrumentCall({ tool, isin: null, params: {}, run, cache });
      await sharedInstrumentCall({ tool, isin: null, params: {}, run, cache });
    }
    assert.equal(calls, 4);
  });
});
