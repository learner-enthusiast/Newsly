import { Watchlist } from "@/components/home/Watchlist";
import { getWatchlist } from "@/services/watchlist/watchlistService";

export async function WatchlistSection({ userId }: { userId: string }) {
  const entries = await getWatchlist(userId).catch((error: unknown) => {
    console.error("[home] watchlist failed", error);
    return null;
  });
  return entries ? (
    <Watchlist initialEntries={entries} />
  ) : (
    <p className="text-sm text-muted-foreground" role="status">
      Could not load your watchlist. Refresh the page to try again.
    </p>
  );
}
