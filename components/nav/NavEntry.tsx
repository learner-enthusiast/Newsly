import { MascotFace } from "@/components/mascots/Mascot";
import { guideFor } from "@/lib/mascots/guide";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** Row styling shared by the app menu and the sidebar. */
export function navEntryClass(active: boolean) {
  return cn(
    "nav-entry flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring",
    active ? "bg-accent/45" : "hover:bg-muted",
  );
}

/** A menu row: who runs the page, its name, and what you can do there. */
export function NavEntry({ href, label, badge }: { href: string; label: string; badge?: ReactNode }) {
  const { mascot, hint } = guideFor(href);
  return (
    <>
      <MascotFace who={mascot} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-medium">
          <span className="truncate">{label}</span>
          {badge}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{hint}</span>
      </span>
    </>
  );
}
