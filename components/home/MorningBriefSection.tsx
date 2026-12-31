import { MorningBrief } from "@/components/home/MorningBrief";
import { getPersonalStories, getTodaysBrief } from "@/services/brief/dailyBrief";

export async function MorningBriefSection({ userId }: { userId: string }) {
  const data = await Promise.all([getPersonalStories(userId), getTodaysBrief(userId)]).catch(
    (error: unknown) => {
      console.error("[home] brief failed", error);
      return null;
    },
  );
  return data ? (
    <MorningBrief stories={data[0]} initialLines={data[1]?.lines ?? null} />
  ) : (
    <p className="text-sm text-muted-foreground" role="status">
      Could not load your stories. Refresh the page to try again.
    </p>
  );
}
