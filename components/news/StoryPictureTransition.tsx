import { ViewTransition, type ReactNode } from "react";

/** Carries a story's picture from its card to its page and back. */
export function StoryPictureTransition({
  storyId,
  children,
}: {
  storyId: string;
  children: ReactNode;
}) {
  return (
    <ViewTransition name={`story-picture-${storyId}`} share="story-picture" default="none">
      {children}
    </ViewTransition>
  );
}
