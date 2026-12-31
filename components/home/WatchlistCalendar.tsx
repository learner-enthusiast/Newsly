"use client";

import { describeAction, type CalendarEntry } from "@/services/stockData/companyTypes";
import { useEffect, useState } from "react";

const SHOWN_EVENTS = 6;
const DAY_FORMAT = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** Ex-dates coming up for the followed stocks. Silent when there are none. */
export function WatchlistCalendar({ instrumentKeys }: { instrumentKeys: string[] }) {
  const [events, setEvents] = useState<CalendarEntry[]>([]);
  // Refetched only when a stock is added; a removed one is filtered out below.
  const [requested, setRequested] = useState(instrumentKeys);
  if (instrumentKeys.some((key) => !requested.includes(key))) {
    setRequested(instrumentKeys);
  }

  useEffect(() => {
    if (requested.length === 0) {
      return;
    }
    const controller = new AbortController();
    fetch("/api/watchlist/calendar", { signal: controller.signal })
      .then(async (response) => {
        if (response.ok) {
          setEvents(((await response.json()) as { events: CalendarEntry[] }).events);
        }
      })
      // The list itself still works without its calendar.
      .catch(() => undefined);
    return () => controller.abort();
  }, [requested]);

  const shown = events
    .filter((event) => instrumentKeys.includes(event.instrumentKey))
    .slice(0, SHOWN_EVENTS);
  return shown.length > 0 ? <CalendarList events={shown} /> : null;
}

export function CalendarList({ events }: { events: CalendarEntry[] }) {
  return (
    <div className="border-t border-border/60 pt-4 text-sm">
      <h3 className="font-sans text-sm font-semibold">Coming up</h3>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Shares must be bought before the date shown.
      </p>
      <ul className="mt-2 flex flex-col gap-2">
        {events.map((event) => (
          <li
            key={`${event.instrumentKey}-${event.kind}-${event.exDate}`}
            className="flex justify-between gap-3"
          >
            <span className="min-w-0">
              <span className="block truncate">{event.name}</span>
              <span className="text-xs text-muted-foreground">{describeAction(event)}</span>
            </span>
            <time dateTime={event.exDate} className="shrink-0 tabular-nums">
              {DAY_FORMAT.format(new Date(event.exDate))}
            </time>
          </li>
        ))}
      </ul>
    </div>
  );
}
