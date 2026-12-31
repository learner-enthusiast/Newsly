"use client";

import { Gendas } from "@/components/mascots/Genda";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";
import {
  NEWS_BRIEFING_OVERDUE_MESSAGES,
  ShimmerLoadingStatus,
} from "@/components/ui/shimmer-loading-status";
import {
  activeProgressStepLabel,
  sourcesFromLoadingLogs,
} from "@/services/news/newsRequestProgress";
import { MessageSquare, Newspaper } from "lucide-react";
import Link from "next/link";

type NewsGenerationWaitPanelProps = {
  percent: number;
  overdue: boolean;
  catchingUp: boolean;
  mode?: "initial" | "rerun";
  loadingLogs?: string[];
};

export function NewsGenerationWaitPanel({
  percent,
  overdue,
  catchingUp,
  mode = "initial",
  loadingLogs,
}: NewsGenerationWaitPanelProps) {
  const rounded = Math.round(percent);
  const isRerun = mode === "rerun";
  const stage = catchingUp
    ? null
    : isRerun
      ? loadingLogs?.at(-1)?.split(":")[0]
      : activeProgressStepLabel(loadingLogs, "pending");
  const sources = sourcesFromLoadingLogs(loadingLogs);

  return (
    <Card className="shadow-editorial">
      <Gendas className="mx-auto w-52 pt-2" />
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-xl">
          {catchingUp
            ? "Your briefing is ready"
            : isRerun
              ? "Refreshing your briefing"
              : "Preparing your briefing"}
          <Spinner className="text-primary" />
        </CardTitle>
        <CardDescription>
          {catchingUp
            ? "Finishing the progress bar, then your stories will appear."
            : isRerun
              ? "We're searching for new developments and updating your stories. You can stay on this page — progress updates live in the sidebar."
              : "News generation takes approximately 5 minutes. You can wait here, or look at other news and come back — this bar picks up from when the request was created."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <Progress value={rounded} className="w-full">
          <div className="flex w-full items-center gap-2">
            <ProgressLabel>{stage ?? "Research progress"}</ProgressLabel>
            <Spinner className="text-accent" />
            <ProgressValue />
          </div>
        </Progress>

        {sources.length > 0 ? (
          <div className="flex flex-col gap-2" aria-live="polite">
            <p className="text-sm font-medium">
              Reading {sources.length} {sources.length === 1 ? "source" : "sources"}
            </p>
            <ul className="flex flex-wrap gap-1.5">
              {sources.map((source) => (
                <li
                  key={source}
                  className="rounded-md border border-border/60 bg-muted/50 px-2 py-1 text-xs text-muted-foreground"
                >
                  {source}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {overdue ? (
          <ShimmerLoadingStatus
            layout="inline"
            messages={NEWS_BRIEFING_OVERDUE_MESSAGES}
            statusLabel="Briefing still in progress"
          />
        ) : null}

        {!catchingUp && !isRerun ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button
              variant="brand-accent"
              size="sm"
              nativeButton={false}
              render={<Link href="/newsStory" />}
            >
              <Newspaper data-icon="inline-start" />
              Have a look at other news
            </Button>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/chat" />}
            >
              <MessageSquare data-icon="inline-start" />
              Let&apos;s chat
            </Button>
          </div>
        ) : null}

        {!catchingUp && !isRerun ? (
          <p className="text-sm text-muted-foreground">
            Have a topic in mind related to financial markets? Open chat and ask
            — this briefing will keep running in the background.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
