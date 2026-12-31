"use client";

import type { InstrumentSuggestion } from "@/app/api/instruments/suggest/route";
import { WatchlistCalendar } from "@/components/home/WatchlistCalendar";
import { StockSearch } from "@/components/research/StockSearch";
import { CompanyPanel } from "@/components/stocks/CompanyPanel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatChange } from "@/services/watchlist/dayMove";
import { THRESHOLD_CHOICES, type WatchlistEntry } from "@/services/watchlist/watchlistTypes";
import { X } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";

const PRICE_FORMAT = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const DAY_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

async function send<T>(url: string, method: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const payload = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error ?? "Could not update your watchlist");
  }
  return payload;
}

function changeColor(change: number) {
  return change > 0
    ? "text-emerald-700 dark:text-emerald-400"
    : change < 0
      ? "text-destructive"
      : "text-muted-foreground";
}

export function Watchlist({ initialEntries }: { initialEntries: WatchlistEntry[] }) {
  const [entries, setEntries] = useState(initialEntries);
  const [searchKey, setSearchKey] = useState(0);

  async function follow(instrument: InstrumentSuggestion) {
    try {
      const { entries: next } = await send<{ entries: WatchlistEntry[] }>(
        "/api/watchlist",
        "POST",
        { instrumentKey: instrument.instrumentKey },
      );
      setEntries(next);
      setSearchKey((key) => key + 1);
    } catch (error) {
      toast.error((error as Error).message);
    }
  }

  /** Shows the change at once and puts the list back if saving fails. */
  async function change(next: WatchlistEntry[], save: () => Promise<unknown>) {
    const before = entries;
    setEntries(next);
    try {
      await save();
    } catch (error) {
      setEntries(before);
      toast.error((error as Error).message);
    }
  }

  return (
    <section
      id="watchlist"
      aria-labelledby="watchlist-title"
      className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-border/70 bg-card/90 p-4 shadow-paper sm:p-5"
    >
      <div>
        <h2 id="watchlist-title" className="font-display text-xl font-semibold">
          Watchlist
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          After the market closes, you hear about big moves, new dividends and splits, and changes in who owns the company.
        </p>
      </div>
      <StockSearch key={searchKey} onSelect={follow} placeholder="Add a stock by name or symbol" />
      {entries.length > 0 ? (
        <ul className="flex flex-col divide-y divide-border/60">
          {entries.map((entry) => (
            <WatchlistRow
              key={entry.id}
              entry={entry}
              onThreshold={(thresholdPercent) =>
                change(
                  entries.map((row) => (row.id === entry.id ? { ...row, thresholdPercent } : row)),
                  () => send(`/api/watchlist/${entry.id}`, "PATCH", { thresholdPercent }),
                )
              }
              onRemove={() =>
                change(
                  entries.filter((row) => row.id !== entry.id),
                  () => send(`/api/watchlist/${entry.id}`, "DELETE"),
                )
              }
            />
          ))}
        </ul>
      ) : null}
      <WatchlistCalendar instrumentKeys={entries.map((entry) => entry.instrumentKey)} />
    </section>
  );
}

function WatchlistRow({
  entry,
  onThreshold,
  onRemove,
}: {
  entry: WatchlistEntry;
  onThreshold: (percent: number) => void;
  onRemove: () => void;
}) {
  const { move } = entry;
  const [companyOpen, setCompanyOpen] = useState(false);
  const companyId = useId();
  const choices = [...new Set([...THRESHOLD_CHOICES, entry.thresholdPercent])].sort(
    (a, b) => a - b,
  );
  return (
    <li className="py-3 text-sm first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{entry.name}</p>
          <p className="text-xs text-muted-foreground">{entry.tradingSymbol}</p>
        </div>
        <div className="flex shrink-0 items-start gap-2">
          {entry.lastPrice != null && entry.changePercent != null ? (
            <p className="text-right tabular-nums">
              {PRICE_FORMAT.format(entry.lastPrice)}
              <span className={cn("block text-xs", changeColor(entry.changePercent))}>
                {formatChange(entry.changePercent)}
              </span>
            </p>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove ${entry.name}`}
            onClick={onRemove}
          >
            <X />
          </Button>
        </div>
      </div>
      {move ? (
        <div className="mt-2 rounded-xl border border-border/60 bg-muted/40 p-3 leading-relaxed">
          <p className="text-xs text-muted-foreground">
            {DAY_FORMAT.format(new Date(move.tradingDate))}{" "}
            <span className={cn("tabular-nums", changeColor(move.changePercent))}>
              {formatChange(move.changePercent)}
            </span>
          </p>
          <p className="mt-1">
            {move.explanation ?? "No published report explained this move."}
          </p>
          {move.sources.length > 0 ? (
            <ul className="mt-1.5 flex flex-col gap-0.5 text-xs text-muted-foreground">
              {move.sources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-foreground hover:underline"
                  >
                    {source.title}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <label className="flex items-center gap-1.5">
          Alert me at a move of
          <select
            value={entry.thresholdPercent}
            onChange={(event) => onThreshold(Number(event.target.value))}
            className="rounded-md border border-input bg-background px-1.5 py-1 text-foreground"
          >
            {choices.map((percent) => (
              <option key={percent} value={percent}>
                {percent}%
              </option>
            ))}
          </select>
        </label>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-expanded={companyOpen}
          aria-controls={companyId}
          onClick={() => setCompanyOpen((open) => !open)}
        >
          {companyOpen ? "Hide company" : "Peers and owners"}
        </Button>
      </div>
      <div id={companyId} hidden={!companyOpen}>
        {companyOpen ? (
          <CompanyPanel
            instrumentKey={entry.instrumentKey}
            className="mt-2 rounded-xl border border-border/60 p-3"
          />
        ) : null}
      </div>
    </li>
  );
}
