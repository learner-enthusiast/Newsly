"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { BriefLine, PersonalStory } from "@/services/brief/briefTypes";
import { Volume2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

async function failure(response: Response): Promise<Error> {
  const payload = (await response.json().catch(() => ({}))) as { error?: string };
  return new Error(payload.error ?? "Something went wrong. Try again.");
}

export function MorningBrief({
  stories,
  initialLines,
}: {
  stories: PersonalStory[];
  initialLines: BriefLine[] | null;
}) {
  const [lines, setLines] = useState(initialLines);
  const [busy, setBusy] = useState<"brief" | "audio" | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    if (audioUrl) {
      return () => URL.revokeObjectURL(audioUrl);
    }
  }, [audioUrl]);

  async function run(kind: "brief" | "audio", work: () => Promise<void>) {
    setBusy(kind);
    try {
      await work();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const write = () =>
    run("brief", async () => {
      const response = await fetch("/api/brief", { method: "POST" });
      if (!response.ok) {
        throw await failure(response);
      }
      setLines(((await response.json()) as { lines: BriefLine[] }).lines);
    });

  const listen = () =>
    run("audio", async () => {
      const response = await fetch("/api/brief/audio");
      if (!response.ok) {
        throw await failure(response);
      }
      setAudioUrl(URL.createObjectURL(await response.blob()));
    });

  return (
    <section
      aria-labelledby="brief-title"
      className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card/90 p-4 shadow-paper sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="brief-title" className="font-display text-xl font-semibold">
          {lines ? "Your brief for today" : "Picked for you"}
        </h2>
        {lines ? (
          audioUrl ? null : (
            <Button type="button" variant="outline" size="sm" disabled={busy != null} onClick={listen}>
              {busy === "audio" ? <Spinner data-icon="inline-start" /> : <Volume2 data-icon="inline-start" />}
              {busy === "audio" ? "Recording" : "Listen"}
            </Button>
          )
        ) : stories.length > 0 ? (
          <Button type="button" size="sm" disabled={busy != null} onClick={write}>
            {busy === "brief" ? <Spinner data-icon="inline-start" /> : null}
            {busy === "brief" ? "Writing your brief" : "Brief me"}
          </Button>
        ) : null}
      </div>
      {audioUrl ? (
        <audio controls autoPlay src={audioUrl} aria-label="Your brief, read aloud" className="w-full" />
      ) : null}
      {lines ? (
        <ul className="flex max-w-prose flex-col gap-3 leading-relaxed" aria-live="polite">
          {lines.map((line, index) => (
            <li key={index}>
              {line.text}{" "}
              {line.storyId ? (
                <Link
                  href={`/newsStory/${line.storyId}`}
                  className="text-sm whitespace-nowrap text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Read story
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      ) : stories.length > 0 ? (
        <ul className="flex flex-col divide-y divide-border/60">
          {stories.map((story) => (
            <li key={story.id} className="py-3 first:pt-0 last:pb-0">
              <Link href={`/newsStory/${story.id}`} className="font-medium leading-snug hover:underline">
                {story.title}
              </Link>
              <p className="mt-0.5 text-xs text-muted-foreground">{story.reason ?? story.category}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          No new community stories in the last three days. Start a briefing to get your own.
        </p>
      )}
    </section>
  );
}
