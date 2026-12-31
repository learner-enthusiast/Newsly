"use client";

import { MascotNote } from "@/components/mascots/MascotNote";
import { PageBanner } from "@/components/mascots/PageBanner";
import { ChatMarkdown } from "@/components/chat/ChatMarkdown";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { AskPayload, SearchHit, SearchKind } from "@/services/search/searchTypes";
import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

const KIND_LABEL: Record<SearchKind, string> = {
  story: "Story",
  chat: "Chat",
  report: "Report",
};

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

type Loadable<T> =
  | { state: "idle" | "loading" }
  | { state: "done"; data: T }
  | { state: "error"; message: string };

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error ?? "Something went wrong. Try again.");
  }
  return payload;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

/** `query` comes from the URL, so a search can be linked, reloaded and reached with Back. */
export function SearchView({ query, signedIn }: { query: string; signedIn: boolean }) {
  const router = useRouter();
  const [text, setText] = useState(query);
  const [results, setResults] = useState<Loadable<SearchHit[]>>({
    state: query ? "loading" : "idle",
  });
  const [answer, setAnswer] = useState<Loadable<AskPayload>>({ state: "idle" });

  useEffect(() => {
    if (!query) {
      return;
    }
    const abort = new AbortController();
    fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: abort.signal })
      .then((response) => readJson<{ hits: SearchHit[] }>(response))
      .then(({ hits }) => setResults({ state: "done", data: hits }))
      .catch((error: unknown) => {
        if (!abort.signal.aborted) {
          setResults({ state: "error", message: messageOf(error) });
        }
      });
    return () => abort.abort();
  }, [query]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const next = text.trim();
    if (next && next !== query) {
      router.push(`/search?q=${encodeURIComponent(next)}`);
    }
  }

  async function ask() {
    setAnswer({ state: "loading" });
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: query }),
      });
      setAnswer({ state: "done", data: await readJson<AskPayload>(response) });
    } catch (error) {
      setAnswer({ state: "error", message: messageOf(error) });
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-6 md:py-8">
      <PageBanner
        who="bargad"
        className="mb-0"
        title="Search"
        lead={
          signedIn
            ? "Community stories, plus your own chats, drafts and research reports."
            : "Community stories. Sign in to search your chats and reports too."
        }
      />

      <form onSubmit={submit} role="search" className="flex gap-2">
        <Input
          type="search"
          name="q"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="RBI rate decision"
          aria-label="Search"
          minLength={2}
          maxLength={200}
          autoFocus={!query}
        />
        <Button type="submit">
          <Search data-icon="inline-start" />
          Search
        </Button>
      </form>

      {signedIn && query ? (
        <AnswerPanel answer={answer} onAsk={ask} />
      ) : null}

      <div aria-live="polite" aria-busy={results.state === "loading"}>
        {results.state === "loading" ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> Searching
          </p>
        ) : results.state === "error" ? (
          <p className="text-sm text-destructive" role="alert">
            {results.message}
          </p>
        ) : results.state === "done" ? (
          results.data.length === 0 ? (
            <MascotNote who="bargad">
              No matches for “{query}”. Try fewer or different words.
            </MascotNote>
          ) : (
            <HitList hits={results.data} />
          )
        ) : null}
      </div>
    </div>
  );
}

function AnswerPanel({ answer, onAsk }: { answer: Loadable<AskPayload>; onAsk: () => void }) {
  if (answer.state === "done") {
    return (
      <section
        aria-label="Answer"
        className="rounded-2xl border border-border/70 bg-card/90 p-4 text-sm shadow-paper sm:p-5"
      >
        <ChatMarkdown content={answer.data.answer} />
        <p className="mt-3 text-xs text-muted-foreground">
          Written only from the results it cites. Information, not investment advice.
        </p>
      </section>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3" aria-live="polite">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={answer.state === "loading"}
        onClick={onAsk}
      >
        {answer.state === "loading" ? <Spinner data-icon="inline-start" /> : null}
        {answer.state === "loading" ? "Reading your results" : "Answer this from my library"}
      </Button>
      {answer.state === "error" ? (
        <p className="text-sm text-muted-foreground">{answer.message}</p>
      ) : null}
    </div>
  );
}

export function HitList({ hits }: { hits: SearchHit[] }) {
  return (
    <ul className="flex flex-col divide-y divide-border/60">
      {hits.map((hit) => (
        <li key={`${hit.kind}:${hit.id}`} className="py-4 first:pt-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary">{KIND_LABEL[hit.kind]}</Badge>
            <time dateTime={hit.date}>{DATE_FORMAT.format(new Date(hit.date))}</time>
          </div>
          <Link
            href={hit.href}
            className="font-display mt-1.5 block text-lg leading-snug font-semibold hover:text-primary"
          >
            {hit.title}
          </Link>
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {hit.snippet}
          </p>
        </li>
      ))}
    </ul>
  );
}
