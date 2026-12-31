"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { setVisibleTimeout } from "@/lib/visibleTimeout";
import { cn } from "@/lib/utils";
import type {
  StoryEvidenceBlock,
  StoryEvidenceClaim,
  StoryEvidencePayload,
  StoryUpdateEntry,
} from "@/services/evidence/evidenceTypes";
import { ExternalLink, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const CHECK_POLL_MS = 5_000;
/** A check takes well under a minute; after this the button comes back. */
const CHECK_POLLS = 18;

async function fetchEvidence(storyId: string): Promise<StoryEvidencePayload> {
  const response = await fetch(`/api/news/stories/${storyId}/evidence`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Could not load the source check");
  }
  return (await response.json()) as StoryEvidencePayload;
}

/** Source check and update history. `version` changes when the story is rewritten. */
export function StoryEvidence({ storyId, version }: { storyId: string; version: string }) {
  const [data, setData] = useState<StoryEvidencePayload | null>(null);
  const [pollsLeft, setPollsLeft] = useState(0);
  const checking = pollsLeft > 0 && (data?.claims.length ?? 0) === 0;

  useEffect(() => {
    let cancelled = false;
    fetchEvidence(storyId)
      .then((payload) => !cancelled && setData(payload))
      // Extra information only: the story itself is already on the page.
      .catch((error: unknown) => console.warn(error));
    return () => {
      cancelled = true;
    };
  }, [storyId, version]);

  useEffect(() => {
    if (!checking) {
      return;
    }
    return setVisibleTimeout(() => {
      fetchEvidence(storyId)
        .then(setData)
        .catch((error: unknown) => console.warn(error))
        .finally(() => setPollsLeft((left) => left - 1));
    }, CHECK_POLL_MS);
  }, [checking, pollsLeft, storyId]);

  async function startCheck() {
    const response = await fetch(`/api/news/stories/${storyId}/evidence`, { method: "POST" });
    if (response.ok) {
      setPollsLeft(CHECK_POLLS);
    } else {
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      toast.error(payload.error ?? "Could not start the source check");
    }
  }

  if (!data) {
    return null;
  }

  return (
    <>
      {data.claims.length > 0 ? (
        <EvidenceText blocks={data.blocks} claims={data.claims} />
      ) : data.canCheck ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/90 p-4 sm:p-5">
          <p className="text-sm text-muted-foreground">
            See which source passage backs each sentence of this story.
          </p>
          <Button type="button" variant="outline" size="sm" disabled={checking} onClick={startCheck}>
            {checking ? <Spinner data-icon="inline-start" /> : null}
            {checking ? "Checking sources" : "Check sources"}
          </Button>
        </section>
      ) : null}
      {data.updates.length > 0 ? <StoryUpdates updates={data.updates} /> : null}
    </>
  );
}

const BLOCK_CLASS: Record<StoryEvidenceBlock["kind"], string> = {
  heading: "font-display pt-2 text-lg font-semibold",
  paragraph: "leading-relaxed",
  item: "border-l border-border pl-4 leading-relaxed",
};

function isDisputed(claim: StoryEvidenceClaim): boolean {
  return claim.passages.some((passage) => passage.stance === "contradicts");
}

export function EvidenceText({
  blocks,
  claims,
}: {
  blocks: StoryEvidenceBlock[];
  claims: StoryEvidenceClaim[];
}) {
  const [open, setOpen] = useState<number | null>(null);
  const disputed = claims.filter(isDisputed).length;

  return (
    <section
      aria-labelledby="story-evidence"
      className="rounded-2xl border border-border/70 bg-card/90 p-4 shadow-paper sm:p-5"
    >
      <h2 id="story-evidence" className="font-display text-xl font-semibold">
        The story, checked against its sources
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Select an underlined sentence to see the passage behind it.
        {disputed > 0
          ? ` Sources disagree on ${disputed} ${disputed === 1 ? "sentence" : "sentences"}.`
          : null}
      </p>
      <div className="mt-4 flex max-w-prose flex-col gap-3 text-sm">
        {blocks.map((block, blockIndex) => {
          const claimHere = block.segments.some((s) => s.claim != null && s.claim === open);
          return (
            <div key={blockIndex}>
              <p className={BLOCK_CLASS[block.kind]}>
                {block.segments.map((segment, index) => {
                  const claimIndex = segment.claim;
                  if (claimIndex == null) {
                    return <span key={index}>{segment.text}</span>;
                  }
                  const expanded = open === claimIndex;
                  const warn = isDisputed(claims[claimIndex]!);
                  return (
                    <button
                      key={index}
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setOpen(expanded ? null : claimIndex)}
                      className={cn(
                        "inline cursor-pointer rounded-sm text-left underline decoration-dotted underline-offset-4 transition-colors hover:bg-accent/30",
                        warn ? "decoration-destructive" : "decoration-muted-foreground",
                        expanded && "bg-accent/40",
                      )}
                    >
                      {segment.text}
                      {warn ? (
                        <TriangleAlert
                          className="ml-1 inline size-3.5 text-destructive"
                          aria-label="Sources disagree"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </p>
              {claimHere && open != null ? <Passages claim={claims[open]!} /> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Passages({ claim }: { claim: StoryEvidenceClaim }) {
  return (
    <ul className="mt-2 mb-1 flex flex-col gap-2">
      {claim.passages.map((passage, index) => (
        <li key={index} className="rounded-xl border border-border/60 bg-muted/40 p-3">
          <Badge variant={passage.stance === "contradicts" ? "destructive" : "secondary"}>
            {passage.stance === "contradicts" ? "Disagrees" : "Supports"}
          </Badge>
          <blockquote className="mt-2 leading-relaxed">“{passage.quote}”</blockquote>
          <a
            href={passage.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
          >
            {passage.source.title}, {passage.source.domain}
            <ExternalLink className="size-3 shrink-0" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function StoryUpdates({ updates }: { updates: StoryUpdateEntry[] }) {
  return (
    <section
      aria-labelledby="story-updates"
      className="rounded-2xl border border-border/70 bg-card/90 p-4 shadow-paper sm:p-5"
    >
      <h2 id="story-updates" className="font-display text-xl font-semibold">
        What changed
      </h2>
      <ol className="mt-4 flex max-w-prose flex-col gap-5 border-l border-border pl-5 text-sm">
        {updates.map((update) => (
          <li key={update.id}>
            <time dateTime={update.createdAt} className="text-xs text-muted-foreground">
              {DATE_FORMAT.format(new Date(update.createdAt))}
            </time>
            {update.changes.length > 0 ? (
              <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 leading-relaxed">
                {update.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 leading-relaxed">{update.reason}</p>
            )}
            {update.newSources.length > 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                New sources:{" "}
                {update.newSources.map((source, index) => (
                  <span key={source.url}>
                    {index > 0 ? ", " : null}
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-foreground hover:underline"
                    >
                      {source.domain}
                    </a>
                  </span>
                ))}
              </p>
            ) : null}
            <details className="mt-2">
              <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
                Before this update
              </summary>
              <p className="mt-1 font-medium">{update.previousTitle}</p>
              <p className="mt-1 leading-relaxed text-muted-foreground">{update.previousSummary}</p>
            </details>
          </li>
        ))}
      </ol>
    </section>
  );
}
