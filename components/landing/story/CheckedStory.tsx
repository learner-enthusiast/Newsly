"use client";

import { CHECK } from "@/lib/landing/content";
import { cn } from "@/lib/utils";
import { useState } from "react";

/** A working miniature of the source check on a story page. */
export function CheckedStory() {
  const [open, setOpen] = useState(1);
  const claim = CHECK.claims[open]!;

  return (
    <div className="rounded-[6px_28px_6px_10px] bg-[#fffaf0] p-5 text-[#17304a] shadow-[0_24px_50px_-28px_rgb(23_48_74/.7)] sm:p-7">
      <p className="text-lg leading-relaxed sm:text-xl">
        {CHECK.before}
        {CHECK.claims.map((item, index) => {
          const disputed = item.passages.some((passage) => !passage.agrees);
          return (
            <span key={item.text}>
              <button
                type="button"
                aria-expanded={open === index}
                aria-controls="landing-passages"
                onClick={() => setOpen(index)}
                className={cn(
                  "inline cursor-pointer rounded-sm text-left underline decoration-2 underline-offset-4 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17304a]",
                  disputed ? "decoration-[#bf3b28]" : "decoration-[#4c8a4b]",
                  open === index ? "bg-[#f4c94f]/55" : "hover:bg-[#f4c94f]/25",
                )}
              >
                {item.text}
              </button>{" "}
            </span>
          );
        })}
      </p>
      {/* Room for two passages, so choosing a sentence does not move the page. */}
      <ul id="landing-passages" aria-live="polite" className="mt-5 flex min-h-60 flex-col gap-3 sm:min-h-52">
        {claim.passages.map((passage, index) => (
          <li
            key={passage.quote}
            className="landing-passage rounded-md border-l-4 bg-[#f1ead9] px-4 py-3"
            style={{
              borderColor: passage.agrees ? "#4c8a4b" : "#bf3b28",
              animationDelay: `${index * 70}ms`,
            }}
          >
            <p className={cn("text-sm font-semibold", passage.agrees ? "text-[#2f6b3a]" : "text-[#a83120]")}>
              {passage.agrees ? "Supports" : "Disagrees"}
            </p>
            <p className="mt-0.5 leading-snug">“{passage.quote}”</p>
            <p className="mt-1 text-sm text-[#17304a]/75">{passage.from}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-[#17304a]/75">{CHECK.note}</p>
    </div>
  );
}
