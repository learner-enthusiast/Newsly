import { cn } from "@/lib/utils";
import { useId } from "react";

/** Dabba, a robot built from a stacked steel lunchbox. Answers live in the tins. Decorative. */
export function Dabba({ thinking = false, className }: { thinking?: boolean; className?: string }) {
  const id = useId();
  const steel = `url(#${id}steel)`;
  return (
    <svg viewBox="0 0 340 420" aria-hidden="true" focusable="false" className={cn("overflow-visible", className)}>
      <defs>
        <linearGradient id={`${id}steel`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a9b6bd" />
          <stop offset=".25" stopColor="#f3f7f7" />
          <stop offset=".6" stopColor="#cbd6da" />
          <stop offset="1" stopColor="#7f9099" />
        </linearGradient>
      </defs>
      <g className="mina-breathe">
        {/* Legs */}
        <path d="M134 356v36M206 356v36" stroke="#8a5229" strokeWidth="13" strokeLinecap="round" />
        <path d="M108 402c0-16 40-16 40 0ZM192 402c0-16 40-16 40 0Z" fill="#c0703a" stroke="#8a5229" strokeWidth="4" strokeLinejoin="round" />
        {/* What the top tin is cooking up */}
        <g className="cast-pop">
          <rect x="112" y="18" width="58" height="74" rx="5" fill="#fffaf0" stroke="#d8c7a4" strokeWidth="3" transform="rotate(-9 140 60)" />
          <path d="M118 66l14-14 12 8 18-24" stroke="#bf3b28" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="178" y="30" width="50" height="60" rx="5" fill="#ffe9a3" stroke="#d9b64e" strokeWidth="3" transform="rotate(10 200 60)" />
          <path d="M192 50l26 5M190 62l26 5" stroke="#17304a" strokeWidth="4" strokeLinecap="round" />
        </g>
        <g className="cast-lid">
          <path d="M88 84c10-22 154-22 164 0Z" fill={steel} stroke="#6f808a" strokeWidth="4" strokeLinejoin="round" />
          <path d="M150 66c0-20 40-20 40 0" stroke="#c0703a" strokeWidth="9" strokeLinecap="round" fill="none" />
        </g>
        {/* Clamp frame */}
        <path d="M76 116v216M264 116v216" stroke="#c0703a" strokeWidth="13" strokeLinecap="round" />
        {/* Tins */}
        <g stroke="#6f808a" strokeWidth="4">
          <rect x="84" y="84" width="172" height="124" rx="20" fill={steel} />
          <rect x="84" y="212" width="172" height="70" rx="16" fill={steel} />
          <rect x="84" y="286" width="172" height="72" rx="18" fill={steel} />
        </g>
        <path d="M86 210h168M86 284h168" stroke="#c0703a" strokeWidth="9" strokeLinecap="round" />
        {/* Engraved leaves */}
        <g stroke="#7f9099" strokeWidth="4" strokeLinecap="round" fill="none">
          <path d="M112 326c20-18 36-18 58 0 22 18 38 18 58 0M128 314v-8M170 326v-12M212 338v8" />
        </g>
        {/* Dial */}
        <circle cx="128" cy="247" r="17" fill="#fffaf0" stroke="#c0703a" strokeWidth="5" />
        <path className={thinking ? "cast-spin" : undefined} d="M128 237v20" stroke="#bf3b28" strokeWidth="5" strokeLinecap="round" />
        <g fill="#f4c94f" stroke="#6f808a" strokeWidth="3">
          <circle cx="176" cy="247" r="9" />
          <circle cx="204" cy="247" r="9" fill="#5c8d47" />
          <circle cx="232" cy="247" r="9" fill="#d44a33" />
        </g>
        {/* Face plate */}
        <rect x="104" y="104" width="132" height="84" rx="26" fill="#3a2418" />
        <g className="mina-blink" fill="#ffcf5c">
          <rect x="130" y="124" width="20" height="28" rx="10" />
          <rect x="190" y="124" width="20" height="28" rx="10" />
        </g>
        <path d="M154 162c8 10 24 10 32 0" stroke="#ffcf5c" strokeWidth="6" strokeLinecap="round" fill="none" />
        {/* Arms */}
        <path d="M74 236c-34 6-48 32-40 62" stroke="#8a5229" strokeWidth="13" strokeLinecap="round" fill="none" />
        <circle cx="35" cy="304" r="14" fill="#c0703a" />
        <g className="mina-wave">
          <path d="M266 236c30-2 44-20 44-48" stroke="#8a5229" strokeWidth="13" strokeLinecap="round" fill="none" />
          <circle cx="310" cy="182" r="14" fill="#c0703a" />
          <path d="M302 192l18-62 10-14 0 18-18 62Z" fill="#f4c94f" stroke="#a9781c" strokeWidth="3" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}
