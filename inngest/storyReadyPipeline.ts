/**
 * Follow-up work on a finished or updated story, away from the pipeline that wrote
 * it, so a failure here never fails a briefing.
 *
 * Event: `story/ready` `{ storyId }`, sent by the news, rerun and chat story
 * pipelines, and by "Check sources" on a story page.
 */

import { z } from "zod";
import { inngest } from "@/clients/inngestClient";
import { checkStoryEvidence } from "@/services/evidence/storyEvidence";
import { indexStoryForSearch } from "@/services/search/indexContent";

export const STORY_READY_EVENT = "story/ready" as const;

const storyReadyDataSchema = z.object({ storyId: z.uuid() });

export function storyReadyEvents(storyIds: string[]) {
  return storyIds.map((storyId) => ({ name: STORY_READY_EVENT, data: { storyId } }));
}

export const storyReadyFunction = inngest.createFunction(
  {
    id: "story-ready",
    name: "Story follow-up",
    triggers: [{ event: STORY_READY_EVENT }],
    concurrency: [{ limit: 3 }, { key: "event.data.storyId", limit: 1 }],
    retries: 2,
  },
  async ({ event, step }) => {
    const { storyId } = storyReadyDataSchema.parse(event.data);
    const [indexed, evidence] = await Promise.all([
      step.run("index-for-search", () => indexStoryForSearch(storyId)),
      step.run("check-evidence", () => checkStoryEvidence(storyId)),
    ]);
    return { storyId, indexed, ...evidence };
  },
);
