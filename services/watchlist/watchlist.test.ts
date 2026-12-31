import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dayMove, formatChange, tradedOn } from "./dayMove";
import { citedExplanation } from "./citedExplanation";

describe("dayMove", () => {
  it("measures from the previous close, trusting the net change first", () => {
    assert.deepEqual(dayMove({ last_price: 95, net_change: -5, prev_close_price: 95 }), {
      lastPrice: 95,
      previousClose: 100,
      changePercent: -5,
    });
    assert.equal(dayMove({ last_price: 103, prev_close_price: 100 })?.changePercent, 3);
  });

  it("gives nothing for quotes without usable prices", () => {
    assert.equal(dayMove({}), null);
    assert.equal(dayMove({ last_price: 0, net_change: 0 }), null);
    assert.equal(dayMove({ last_price: 10, net_change: 10 }), null);
  });
});

describe("tradedOn", () => {
  it("compares the last trade with the trading day in India", () => {
    const trade = String(Date.UTC(2026, 11, 30, 19, 0));
    assert.equal(tradedOn({ last_trade_time: trade }, "2026-12-31"), true);
    assert.equal(tradedOn({ last_trade_time: trade }, "2026-12-30"), false);
    assert.equal(tradedOn({}, "2026-12-31"), false);
  });
});

describe("formatChange", () => {
  it("always shows the direction", () => {
    assert.deepEqual([3, -4.256, 0].map(formatChange), ["+3.00%", "-4.26%", "0.00%"]);
  });
});

describe("citedExplanation", () => {
  const reports = [
    { title: "A", url: "https://a" },
    { title: "B", url: "https://b" },
  ];

  it("keeps cited sentences and only the reports they cite", () => {
    assert.deepEqual(
      citedExplanation(
        [
          { text: "Profit fell.", reports: [2, 7] },
          { text: "Invented.", reports: [9] },
        ],
        reports,
      ),
      { explanation: "Profit fell.", sources: [{ title: "B", url: "https://b" }] },
    );
  });

  it("has no explanation when nothing is cited", () => {
    assert.deepEqual(citedExplanation([], reports), { explanation: null, sources: [] });
  });
});
