import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** A headline on a slip of paper, with eyes and legs of its own. */
export function Slip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative rounded-[4px_14px_4px_6px] bg-[#fffaf0] px-4 pt-5 pb-3 text-[#17304a] shadow-[0_10px_22px_-12px_rgb(23_48_74/.55)]",
        className,
      )}
    >
      <svg viewBox="0 0 44 16" aria-hidden="true" className="absolute top-1.5 left-4 w-8">
        <g className="mina-blink">
          <circle cx="8" cy="8" r="4" fill="#17304a" />
          <circle cx="26" cy="8" r="4" fill="#17304a" />
          <circle cx="9.4" cy="6.6" r="1.3" fill="#fff" />
          <circle cx="27.4" cy="6.6" r="1.3" fill="#fff" />
        </g>
      </svg>
      {children}
      <svg viewBox="0 0 40 14" aria-hidden="true" className="absolute top-full left-5 -mt-px w-10">
        <path d="M10 0v10h6M26 0v10h6" stroke="#17304a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    </div>
  );
}
