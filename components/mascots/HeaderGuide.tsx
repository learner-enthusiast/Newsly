"use client";

import { MascotFace } from "@/components/mascots/Mascot";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { guideFor, MASCOTS } from "@/lib/mascots/guide";
import { usePathname } from "next/navigation";

/** Whoever runs the current page, up in the header. Press for tips about the page. */
export function HeaderGuide() {
  const { mascot, title, tips } = guideFor(usePathname());
  const { name, job } = MASCOTS[mascot];
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Tips for this page from ${name}`}
        className="group flex shrink-0 items-center gap-2 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        <MascotFace
          key={mascot}
          who={mascot}
          lively
          className="guide-arrive size-10 ring-2 ring-[#fffaf0] transition-transform duration-150 group-hover:-rotate-6 group-active:scale-95 dark:ring-[#4a6aa3]"
        />
        <span className="rounded-full rounded-bl-sm bg-[#fffaf0] px-3 py-1 text-sm font-medium text-[#17304a] max-lg:hidden">
          Page tips
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={10} className="w-80 rounded-2xl rounded-tl-sm">
        <div>
          <PopoverTitle className="font-brand text-lg leading-snug">{title}</PopoverTitle>
          <ul className="mt-2 flex list-disc flex-col gap-2 pl-4 leading-relaxed">
            {tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
          <p className="mt-3 text-muted-foreground">
            {name} {job}.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
