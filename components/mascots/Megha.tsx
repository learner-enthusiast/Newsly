import { cn } from "@/lib/utils";
import { useId } from "react";

/** Megha, the sky whale who carries the mail in a lantern-lit cabin. Decorative. */
export function Megha({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 680 440" aria-hidden="true" focusable="false" className={cn("overflow-visible", className)}>
      <defs>
        <linearGradient id={`${id}skin`} x1=".3" y1="0" x2=".6" y2="1">
          <stop offset="0" stopColor="#5fa9a6" />
          <stop offset=".6" stopColor="#2f7580" />
          <stop offset="1" stopColor="#1f5261" />
        </linearGradient>
        <linearGradient id={`${id}wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c5834a" />
          <stop offset="1" stopColor="#8a5229" />
        </linearGradient>
      </defs>
      <g className="mina-hover">
        {/* Breath of cloud */}
        <g className="cast-puff" fill="#fffdf6">
          <circle cx="462" cy="26" r="20" />
          <circle cx="488" cy="12" r="25" />
          <circle cx="516" cy="28" r="18" />
          <circle cx="488" cy="46" r="11" />
        </g>
        {/* Tail */}
        <g className="cast-tail">
          <path d="M150 196C112 184 92 150 88 112 62 124 34 118 10 94c4 48 32 78 70 84-22 18-32 42-28 70 34-6 62-18 84-40Z" fill="#2f7580" />
        </g>
        {/* Body */}
        <path d="M112 190c70 6 104-32 162-68 84-52 206-60 290-6 58 38 84 92 72 142-12 48-66 70-146 72-150 4-304-26-378-140Z" fill={`url(#${id}skin)`} />
        <path d="M250 268c90 26 220 24 386-16-10 54-66 76-146 78-90 2-180-16-240-62Z" fill="#fbecca" />
        <path d="M330 294c80 14 180 8 290-14M392 314c62 6 136 0 200-16" stroke="#d9b98a" strokeWidth="4" strokeLinecap="round" fill="none" />
        {/* Block-print pattern along her back */}
        <g fill="#f4c94f">
          {[[250, 172], [298, 142], [352, 120], [410, 108]].map(([x, y]) => (
            <g key={x}>
              <circle cx={x} cy={y} r="6" />
              {[0, 60, 120, 180, 240, 300].map((turn) => (
                <ellipse key={turn} cx={x} cy={y! - 14} rx="4" ry="7" fill="#fbecca" transform={`rotate(${turn} ${x} ${y})`} />
              ))}
            </g>
          ))}
        </g>
        {/* Face */}
        <g className="mina-blink">
          <circle cx="540" cy="196" r="17" fill="#fffdf6" />
          <circle cx="544" cy="198" r="11" fill="#14252c" />
          <circle cx="549" cy="193" r="4" fill="#fff" />
        </g>
        <path d="M518 168c10-10 26-12 38-4" stroke="#1f5261" strokeWidth="6" strokeLinecap="round" fill="none" />
        <ellipse cx="520" cy="230" rx="18" ry="10" fill="#f08a6a" opacity=".6" />
        <path d="M634 238c-24 22-54 26-84 14" stroke="#173f4c" strokeWidth="6" strokeLinecap="round" fill="none" />
        {/* Ropes and cabin */}
        <path d="M296 296l22 58M470 318l-14 36M384 322v32" stroke="#7a4a26" strokeWidth="6" strokeLinecap="round" />
        <g className="cast-cabin">
          <path d="M288 352h198l-16-24H304Z" fill="#d44a33" />
          <path d="M296 352h182v44q0 26-26 26H322q-26 0-26-26Z" fill={`url(#${id}wood)`} />
          <g fill="#ffe08a" stroke="#6e4020" strokeWidth="4">
            <rect x="314" y="364" width="32" height="32" rx="6" />
            <rect x="428" y="364" width="32" height="32" rx="6" />
            <circle cx="387" cy="380" r="18" />
          </g>
          <path d="M300 408h174" stroke="#6e4020" strokeWidth="4" opacity=".5" />
          <g transform="rotate(8 500 392)">
            <path d="M478 380h30" stroke="#7a4a26" strokeWidth="5" />
            <rect x="492" y="382" width="40" height="28" rx="3" fill="#fffaf0" stroke="#d8c7a4" strokeWidth="2.5" />
            <path d="m493 384 19 14 19-14" fill="none" stroke="#d8c7a4" strokeWidth="3" />
          </g>
        </g>
        {/* Near fin */}
        <g className="cast-fin">
          <path d="M430 256c-10 44-50 76-104 78-8-40 24-78 72-92Z" fill="#26646f" />
          <path d="M404 272c-14 22-34 36-58 44" stroke="#5fa9a6" strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      </g>
    </svg>
  );
}
