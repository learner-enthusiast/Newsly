/**
 * After the Indian market closes: finds followed stocks that moved past someone's
 * threshold, explains each move from published reports, and notifies its followers.
 * A stock is explained once, however many people follow it.
 */

import { inngest } from "@/clients/inngestClient";
import { isUpstoxConfigured } from "@/clients/upstoxClient";
import { istDateKey } from "@/lib/usage/istTime";
import { listFollowedInstruments } from "@/repositories/watchlist";
import { dayMove, tradedOn } from "@/services/watchlist/dayMove";
import { quotesByInstrument, recordMoveAndAlert } from "@/services/watchlist/watchlistService";

/** 16:00 IST on weekdays, half an hour after the close. */
export const WATCHLIST_ALERTS_CRON = "30 10 * * 1-5";

const QUOTE_BATCH = 500;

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
    return { moves: moves.length, alerted };
  },
);
