import { PageBanner } from "@/components/mascots/PageBanner";
import { MorningBriefSection } from "@/components/home/MorningBriefSection";
import { WatchlistSection } from "@/components/home/WatchlistSection";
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
      <div className="landing-section pt-6">
        <PageBanner
          who="mina"
          className="mb-0 sm:min-h-64"
          title="Pick up a story, or ask a question"
          lead="Mina has your brief, your watchlist and what other readers are talking about."
        >
          <Button variant="brand" size="lg" nativeButton={false} render={<Link href="/news" />}>
            Browse news
          </Button>
          <Button variant="outline" size="lg" className="rounded-full" nativeButton={false} render={<Link href="/chat" />}>
            Open chat
          </Button>
        </PageBanner>
      </div>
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
