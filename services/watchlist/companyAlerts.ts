/** Upcoming corporate actions and new shareholding filings for followed stocks. */

import {
  createIdempotentNotification,
  corporateActionNotification,
  shareHoldingNotification,
} from "@/services/notifications/pipelineNotifications";
import {
  findHoldingPeriod,
  listFollowers,
  listWatchlistItems,
  saveHoldingPeriod,
} from "@/repositories/watchlist";
import { addDays } from "@/services/watchlist/addDays";
import { companyActions, companyShareHoldings, isinOf } from "@/services/stockData/companyData";
import type { CalendarEntry } from "@/services/stockData/companyTypes";
import { notableHoldingChanges } from "@/services/stockData/parseCompanyData";

/** Long enough to buy or sell before the ex-date, weekends included. */
const NOTICE_DAYS = 5;

type FollowedStock = { instrumentKey: string; name: string };

/** What is coming up for the user's stocks, soonest first. */
export async function getWatchlistCalendar(
  userId: string,
  today: string,
): Promise<CalendarEntry[]> {
  const items = await listWatchlistItems(userId);
  const lists = await Promise.all(
    items.map(async ({ instrumentKey, name }) => {
      const isin = isinOf(instrumentKey);
      const actions = isin
        ? await companyActions(isin).catch((error: unknown) => {
            console.warn("[watchlist] corporate actions failed", error);
            return [];
          })
        : [];
      return actions
        .filter((action) => action.exDate >= today)
        .map((action) => ({ ...action, instrumentKey, name }));
    }),
  );
  return lists.flat().sort((a, b) => a.exDate.localeCompare(b.exDate));
}

async function notifyAll(
  userIds: string[],
  notification: (userId: string) => Parameters<typeof createIdempotentNotification>[0],
): Promise<number> {
  const results = await Promise.all(
    userIds.map((userId) => createIdempotentNotification(notification(userId))),
  );
  return results.filter((result) => result.created).length;
}

async function alertUpcomingActions(
  stock: FollowedStock,
  isin: string,
  today: string,
): Promise<number> {
  const lastDay = addDays(today, NOTICE_DAYS);
  const due = (await companyActions(isin)).filter(
    ({ exDate }) => exDate > today && exDate <= lastDay,
  );
  if (due.length === 0) {
    return 0;
  }
  const followers = await listFollowers(stock.instrumentKey);
  let created = 0;
  for (const action of due) {
    created += await notifyAll(followers, (userId) =>
      corporateActionNotification({ userId, ...stock, action }),
    );
  }
  return created;
}

/** A stock's first filing is only remembered: nobody was following when it came out. */
async function alertNewHoldings(stock: FollowedStock, isin: string): Promise<number> {
  const latest = await companyShareHoldings(isin);
  if (!latest) {
    return 0;
  }
  const known = await findHoldingPeriod(stock.instrumentKey);
  if (known === latest.period) {
    return 0;
  }
  const changes = known ? notableHoldingChanges(latest.holdings) : [];
  const created =
    changes.length > 0
      ? await notifyAll(await listFollowers(stock.instrumentKey), (userId) =>
          shareHoldingNotification({ userId, ...stock, period: latest.period, changes }),
        )
      : 0;
  // Saved last, so a failed run tells everyone when it is tried again.
  await saveHoldingPeriod(stock.instrumentKey, latest.period);
  return created;
}

export async function alertCompanyNews(
  stock: FollowedStock,
  today: string,
): Promise<{ alerted: number; failed: number }> {
  const isin = isinOf(stock.instrumentKey);
  if (!isin) {
    return { alerted: 0, failed: 0 };
  }
  const results = await Promise.allSettled([
    alertUpcomingActions(stock, isin, today),
    alertNewHoldings(stock, isin),
  ]);
  let alerted = 0;
  let failed = 0;
  for (const result of results) {
    if (result.status === "fulfilled") {
      alerted += result.value;
    } else {
      failed += 1;
      console.warn(`[watchlist] company news failed for ${stock.instrumentKey}`, result.reason);
    }
  }
  return { alerted, failed };
}
