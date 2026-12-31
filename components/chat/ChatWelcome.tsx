"use client";

import { Dabba } from "@/components/mascots/Dabba";
import { CHAT_QUICK_PROMPTS } from "@/components/chat/chatConstants";
import { Button } from "@/components/ui/button";

type ChatWelcomeProps = {
  onPrompt: (prompt: string) => void;
  disabled?: boolean;
};

export function ChatWelcome({ onPrompt, disabled = false }: ChatWelcomeProps) {
  return (
    <div
      data-chat-welcome
      className="rounded-2xl border border-border/60 bg-card/80 p-6 shadow-paper sm:p-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
        <Dabba className="w-28 shrink-0 max-sm:self-center sm:w-40" />
        <div className="min-w-0 flex-1 space-y-3">
          <h2 className="font-display text-2xl font-semibold leading-tight">
            Hi, I&apos;m Dabba. What would you like to know?
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Ask why something happened, have a story summed up, or compare how
            different outlets tell it. Research replies list their sources.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {CHAT_QUICK_PROMPTS.map((prompt) => (
              <Button
                key={prompt}
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full bg-background/80"
                disabled={disabled}
                onClick={() => onPrompt(prompt)}
              >
                {prompt}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
