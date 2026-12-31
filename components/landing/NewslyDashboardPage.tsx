import { MorningBriefSection } from "@/components/home/MorningBriefSection";
import { WatchlistSection } from "@/components/home/WatchlistSection";
import { Mina, MinaPaint } from "@/components/landing/story/Mina";
import { TrendingSection } from "@/components/landing/TrendingSection";
import { getCachedTrendingStories } from "@/services/news/publicStoryCache";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Suspense } from "react";

/** Signed-in home: the product, not the public story. */
export async function NewslyDashboardPage({ userId }: { userId: string | null }) {
  const trending = await getCachedTrendingStories().catch((error: unknown) => {
    console.error("[home] trending stories failed", error);
    return null;
  });

  return (
    <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-background">
      <section className="landing-section relative pt-16 max-sm:pt-8 pb-4 sm:pt-20">
        <MinaPaint />
        <Mina className="absolute right-10 bottom-0 hidden w-44 lg:block xl:w-52" />
        <p className="text-[0.75rem] font-medium tracking-[0.2em] text-[#c85d3f] uppercase">
          Your desk
        </p>
        <h1 className="font-display mt-5 max-w-3xl text-4xl leading-[1.05] font-normal tracking-tight text-balance sm:text-5xl">
          Pick up a story, or ask a question.
        </h1>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button variant="brand" nativeButton={false} render={<Link href="/news" />}>
            Browse news
          </Button>
          <Button variant="outline" size="lg" className="rounded-full" nativeButton={false} render={<Link href="/chat" />}>
            Open chat
          </Button>
          <Button variant="sketch-outline" nativeButton={false} render={<Link href="/pricing" />}>
            Plans & Pro
          </Button>
        </div>
      </section>
      {userId ? (
        <div className="landing-section grid items-start gap-6 pt-8 pb-12 lg:grid-cols-[1.4fr_1fr]">
          <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
            <MorningBriefSection userId={userId} />
          </Suspense>
          <Suspense fallback={<Skeleton className="h-48 rounded-2xl" />}>
            <WatchlistSection userId={userId} />
          </Suspense>
        </div>
      ) : null}
      <TrendingSection stories={trending} />
    </main>
  );
}
