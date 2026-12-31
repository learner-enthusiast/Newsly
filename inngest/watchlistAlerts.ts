/**
 * After the Indian market closes: finds followed stocks that moved past someone's
 * threshold, explains each move from published reports, and notifies its followers.
 * A stock is explained once, however many people follow it.
 * Then tells followers about dividends, splits and other events of the coming days, and
 * about new shareholding filings.
 */

import { inngest } from "@/clients/inngestClient";
import { isUpstoxConfigured } from "@/clients/upstoxClient";
import { istDateKey } from "@/lib/usage/istTime";
import { listFollowedInstruments } from "@/repositories/watchlist";
import { dayMove, tradedOn } from "@/services/watchlist/dayMove";
import { alertCompanyNews } from "@/services/watchlist/companyAlerts";
import { quotesByInstrument } from "@/services/watchlist/quotes";
import { recordMoveAndAlert } from "@/services/watchlist/watchlistService";

/** 16:00 IST on weekdays, half an hour after the close. */
export const WATCHLIST_ALERTS_CRON = "30 10 * * 1-5";

const QUOTE_BATCH = 500;
/** Two Upstox calls a stock, well under its limit of calls a second. */
const COMPANY_BATCH = 10;

export const watchlistAlertsFunction = inngest.createFunction(
  {
    id: "watchlist-alerts",
    name: "Watchlist alerts",
    triggers: [{ cron: WATCHLIST_ALERTS_CRON }],
    concurrency: [{ limit: 1 }],
    retries: 2,
  },
  async ({ step }) => {
    const moves = await step.run("find-moves", async () => {
      if (!isUpstoxConfigured()) {
        return [];
      }
      const tradingDate = istDateKey(new Date());
      const followed = await listFollowedInstruments();
      const found = [];
      for (let at = 0; at < followed.length; at += QUOTE_BATCH) {
        const batch = followed.slice(at, at + QUOTE_BATCH);
        const quotes = await quotesByInstrument(batch.map((item) => item.instrumentKey));
        for (const { instrumentKey, name, thresholdPercent } of batch) {
          const quote = quotes.get(instrumentKey);
          const move = quote && tradedOn(quote, tradingDate) ? dayMove(quote) : null;
          if (move && Math.abs(move.changePercent) >= thresholdPercent) {
            found.push({ instrumentKey, name, tradingDate, ...move });
          }
        }
      }
      return found;
    });

    let alerted = 0;
    for (const move of moves) {
      const result = await step.run(`alert-${move.instrumentKey}`, () => recordMoveAndAlert(move));
      alerted += result.alerted;
    }

    const followed = await step.run("list-followed", async () =>
      isUpstoxConfigured() ? await listFollowedInstruments() : [],
    );
    for (let at = 0; at < followed.length; at += COMPANY_BATCH) {
      const results = await step.run(`company-news-${at}`, () => {
        const today = istDateKey(new Date());
        return Promise.all(
          followed.slice(at, at + COMPANY_BATCH).map((stock) => alertCompanyNews(stock, today)),
        );
      });
      alerted += results.reduce((sum, result) => sum + result.alerted, 0);
    }
    return { moves: moves.length, alerted };
  },
);
