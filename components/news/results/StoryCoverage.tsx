"use client";

import type { CoverageOutlet } from "@/services/searchExtras/searchExtrasTypes";
import { useSyncExternalStore } from "react";

const TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
};

const noSubscription = () => () => {};

/** Who reported the event, earliest article first. */
export function StoryCoverage({ outlets }: { outlets: CoverageOutlet[] }) {
  // The server does not know the reader's time zone, so it renders UTC.
  const timeZone = useSyncExternalStore(
    noSubscription,
    () => undefined,
    () => "UTC",
  );
  const format = new Intl.DateTimeFormat("en-GB", { ...TIME_OPTIONS, timeZone });
  if (outlets.length < 2) {
    return null;
  }
  return (
    <section
      aria-labelledby="coverage-title"
      className="rounded-2xl border border-border/70 bg-card/90 p-4 shadow-paper sm:p-5"
    >
      <h2 id="coverage-title" className="font-display text-xl font-semibold">
        Who is covering this
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {outlets.length} outlets in Google News
        {outlets[0]!.publishedAt ? `, earliest from ${outlets[0]!.name}` : ""}.
      </p>
      <ol className="mt-4 ml-3 border-l border-border">
        {outlets.map((outlet) => (
          <li key={outlet.url} className="relative pb-4 pl-6 text-sm last:pb-0">
            <OutletIcon outlet={outlet} />
            <p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{outlet.name}</span>
              {outlet.publishedAt ? (
                <time dateTime={outlet.publishedAt}>
                  {format.format(new Date(outlet.publishedAt))}
                </time>
              ) : null}
            </p>
            <a
              href={outlet.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 block hover:underline"
            >
              {outlet.title}
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

function OutletIcon({ outlet }: { outlet: CoverageOutlet }) {
  return (
    <span
      aria-hidden
      className="absolute top-0 -left-3 flex size-6 items-center justify-center overflow-hidden rounded-full border border-border bg-background text-[0.65rem] font-semibold"
    >
      {outlet.name[0]!.toUpperCase()}
      {outlet.icon ? (
        // Any outlet's icon can appear here, so its host cannot be listed for next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={outlet.icon}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full bg-background object-contain p-0.5"
          ref={(image) => {
            // It may have failed before the page became interactive.
            if (image?.complete && image.naturalWidth === 0) {
              image.hidden = true;
            }
          }}
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      ) : null}
    </span>
  );
}
