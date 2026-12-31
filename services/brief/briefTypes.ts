import { z } from "zod";

export const briefLinesSchema = z.array(
  z.object({ text: z.string(), storyId: z.string().nullable() }),
);
export type BriefLine = z.infer<typeof briefLinesSchema>[number];

export type PersonalStory = {
  id: string;
  title: string;
  summary: string;
  category: string;
  /** Why it is here, for example "You follow HDFC Bank". Null when it is simply important. */
  reason: string | null;
};
