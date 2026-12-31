"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  describeAction,
  type CompanySnapshot,
  type CorporateAction,
  type KeyRatio,
  type Peer,
  type ShareHoldings,
} from "@/services/stockData/companyTypes";
import { formatChange } from "@/services/watchlist/dayMove";
import { useEffect, useState, type ReactNode } from "react";

const SHOWN_ACTIONS = 5;
const EX_DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

type Loaded = { company: CompanySnapshot } | { error: string };

/** Company facts, loaded when the panel is first shown. */
export function CompanyPanel({
  instrumentKey,
  className,
}: {
  instrumentKey: string;
  className?: string;
}) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/stocks/company?${new URLSearchParams({ instrumentKey })}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload = (await response.json().catch(() => ({}))) as Partial<
          { company: CompanySnapshot } & { error: string }
        >;
        setLoaded(
          response.ok && payload.company
            ? { company: payload.company }
            : { error: payload.error ?? "Could not load company data. Try again later." },
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoaded({ error: "Could not load company data. Try again later." });
        }
      });
    return () => controller.abort();
  }, [instrumentKey]);

  if (!loaded) {
    return (
      <div className={cn("flex flex-col gap-2", className)} aria-label="Loading company data">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-24" />
      </div>
    );
  }
  if ("error" in loaded) {
    return (
      <p role="status" className={cn("text-sm text-muted-foreground", className)}>
        {loaded.error}
      </p>
    );
  }
  return <CompanyDetails company={loaded.company} className={className} />;
}

export function CompanyDetails({
  company,
  className,
}: {
  company: CompanySnapshot;
  className?: string;
}) {
  const { facts, ratios, peers, shareHoldings, actions } = company;
  if (!facts && !shareHoldings && ratios.length + peers.length + actions.length === 0) {
    return (
      <p role="status" className={cn("text-sm text-muted-foreground", className)}>
        No company data is available for {company.name} right now.
      </p>
    );
  }
  return (
    <div className={cn("@container text-sm", className)}>
      <div className="grid gap-x-8 gap-y-5 @xl:grid-cols-2">
        {facts ? (
          <Part title="About" className="@xl:col-span-2">
            {facts.description ? (
              <p className="max-w-prose leading-relaxed">
                {facts.description}{" "}
                {facts.sourceUrl ? (
                  <a
                    href={facts.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
                  >
                    Source
                  </a>
                ) : null}
              </p>
            ) : null}
            {facts.facts.length > 0 ? (
              <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                {facts.facts.map((fact) => (
                  <div key={fact.label}>
                    <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </Part>
        ) : null}
        {ratios.length > 0 ? <Ratios ratios={ratios} /> : null}
        {peers.length > 0 ? <Peers peers={peers} /> : null}
        {shareHoldings ? <Owners shareHoldings={shareHoldings} /> : null}
        {actions.length > 0 ? <Actions actions={actions} /> : null}
      </div>
    </div>
  );
}

function Part({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("min-w-0", className)}>
      <h3 className="mb-1.5 font-sans text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

const headCell = "pb-1 text-right text-xs font-normal text-muted-foreground first:text-left";
const cell = "py-1 text-right tabular-nums";

function Ratios({ ratios }: { ratios: KeyRatio[] }) {
  return (
    <Part title="Against its sector">
      <table className="w-full">
        <thead>
          <tr>
            <th scope="col" className={headCell}>Ratio</th>
            <th scope="col" className={headCell}>Company</th>
            <th scope="col" className={headCell}>Sector</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {ratios.map((ratio) => (
            <tr key={ratio.name}>
              <th scope="row" className="py-1 text-left font-normal">{ratio.name}</th>
              <td className={cell}>{ratio.company}</td>
              <td className={cn(cell, "text-muted-foreground")}>{ratio.sector ?? "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Part>
  );
}

function Peers({ peers }: { peers: Peer[] }) {
  return (
    <Part title="Peers">
      <table className="w-full table-fixed">
        <thead>
          <tr>
            <th scope="col" className={cn(headCell, "w-2/5")}>Company</th>
            <th scope="col" className={headCell}>Today</th>
            <th scope="col" className={headCell}>P/E</th>
            <th scope="col" className={headCell}>ROE</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {peers.map((peer) => (
            <tr key={peer.instrumentKey}>
              <th scope="row" className="truncate py-1 text-left font-normal" title={peer.name}>
                {peer.name}
              </th>
              <td className={cell}>
                {peer.changePercent == null ? "–" : formatChange(peer.changePercent)}
              </td>
              <td className={cell}>{peer.priceToEarnings ?? "–"}</td>
              <td className={cell}>{peer.returnOnEquity ?? "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Part>
  );
}

function Owners({ shareHoldings }: { shareHoldings: ShareHoldings }) {
  return (
    <Part title={`Who owns it, ${shareHoldings.period}`}>
      <ul className="flex flex-col gap-2">
        {shareHoldings.holdings.map((row) => (
          <li key={row.category}>
            <div className="flex justify-between gap-3">
              <span>{row.label}</span>
              <span className="tabular-nums">
                {row.percent}%
                {row.change ? (
                  <span className="ml-1.5 text-xs text-muted-foreground">
                    {row.change > 0 ? "up" : "down"} {Math.abs(row.change)}
                  </span>
                ) : null}
              </span>
            </div>
            <div aria-hidden className="mt-1 h-1 rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary/70"
                style={{ width: `${Math.min(100, Math.max(0, row.percent))}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Part>
  );
}

function Actions({ actions }: { actions: CorporateAction[] }) {
  return (
    <Part title="Dividends and share changes">
      <ul className="flex flex-col gap-1">
        {actions.slice(0, SHOWN_ACTIONS).map((action) => (
          <li key={`${action.kind}-${action.exDate}-${action.amount}`} className="flex justify-between gap-3">
            <span>{describeAction(action)}</span>
            <time dateTime={action.exDate} className="shrink-0 text-muted-foreground">
              {EX_DATE_FORMAT.format(new Date(action.exDate))}
            </time>
          </li>
        ))}
      </ul>
    </Part>
  );
}
