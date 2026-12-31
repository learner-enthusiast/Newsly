"use client";

import {
  TrendingCard,
  trendingStoryToCardData,
} from "@/components/landing/TrendingCard";
import { prefersReducedMotion } from "@/lib/motion";
import type { SerializedTrendingNewsStory } from "@/services/news/newsRequestTypes";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

gsap.registerPlugin(useGSAP);

/** `stories` is loaded on the server; null means they could not be loaded. */
export function TrendingSection({
  stories,
}: {
  stories: SerializedTrendingNewsStory[] | null;
}) {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        return;
      }
      gsap.from("[data-trend-card]", {
        opacity: 0,
        y: 20,
        duration: 0.45,
        stagger: 0.08,
        ease: "power2.out",
      });
    },
    { scope: sectionRef },
  );

  return (
    <section
      id="stories"
      ref={sectionRef}
      className="border-t border-border/25 py-16 max-sm:py-10"
    >
      <div className="landing-section flex flex-col gap-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl font-normal tracking-tight sm:text-4xl">
              Stories people are opening
            </h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Top-voted public stories, with the last seven days first.
            </p>
          </div>
          <Link
            href="/newsStory"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#c85d3f] hover:underline"
          >
            Explore more
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        {!stories ? (
          <p className="text-sm text-muted-foreground" role="status">
            Could not load trending stories. Refresh the page to try again.
          </p>
        ) : stories.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border/70 bg-card/40 px-4 py-8 text-center text-sm text-muted-foreground">
            No trending stories yet. Upvote stories in your briefings to see them
            here.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stories.map((story, index) => (
              <div key={story.id} data-trend-card>
                <TrendingCard story={trendingStoryToCardData(story, index + 1)} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
