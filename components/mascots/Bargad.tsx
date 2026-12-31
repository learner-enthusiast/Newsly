import { cn } from "@/lib/utils";
import { useId } from "react";

/** Leaf clumps of the crown: centre, radius and shade (0 dark, 2 light). */
const CROWN = [
  [92, 150, 58, 0], [388, 150, 58, 0], [150, 92, 66, 0], [330, 92, 66, 0], [240, 74, 74, 0],
  [120, 128, 46, 1], [360, 126, 46, 1], [186, 78, 50, 1], [292, 76, 52, 1], [240, 120, 60, 1],
  [150, 104, 28, 2], [214, 58, 32, 2], [286, 54, 26, 2], [346, 100, 26, 2], [92, 134, 20, 2],
] as const;
const SHADES = ["#3f6b3c", "#5c8d47", "#8bb45b"];

/** Bargad, a banyan giant. His roots reach every source, so he does the checking. Decorative. */
export function Bargad({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 480 520" aria-hidden="true" focusable="false" className={cn("overflow-visible", className)}>
      <defs>
        <linearGradient id={`${id}bark`} x1="0" y1="0" x2="1" y2=".4">
          <stop offset="0" stopColor="#b98a62" />
          <stop offset=".55" stopColor="#966a49" />
          <stop offset="1" stopColor="#6b4731" />
        </linearGradient>
      </defs>
      <g className="mina-breathe">
        {/* Hanging roots behind */}
        <g className="cast-sway" stroke="#7d583d" strokeWidth="7" strokeLinecap="round" fill="none">
          <path d="M86 180c-6 50 6 90-4 138M116 190c4 40-6 66 0 104M394 180c8 50-6 88 4 134M364 190c-4 38 6 62 0 98" />
        </g>
        {/* Trunk body, spreading into root feet */}
        <path
          d="M150 150c-14 80-10 150-26 214-12 48-52 84-92 118 34 10 66 0 88-20-2 20-12 34-24 46 42 4 70-14 86-40 6 18 6 30 0 44 34-2 56-18 66-44 10 26 32 42 66 44-8-14-6-28 0-44 14 26 44 44 84 40-12-12-20-28-22-46 24 20 54 30 86 20-42-32-78-70-90-118-16-64-10-134-24-214Z"
          fill={`url(#${id}bark)`}
        />
        <g stroke="#5b3b28" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".45">
          <path d="M168 330c-6 44-22 76-46 104M312 330c6 44 22 76 46 104M240 372v70M200 360c0 34-8 60-18 84M280 360c0 34 8 60 18 84" />
        </g>
        {/* Festival threads */}
        <path d="M134 318c60 22 150 22 212 0M132 334c62 22 154 22 216 0" stroke="#d44a33" strokeWidth="7" strokeLinecap="round" fill="none" />
        <path d="M133 326c61 22 152 22 214 0" stroke="#f4c94f" strokeWidth="5" strokeLinecap="round" fill="none" />
        <path d="M206 344l-8 26M214 345l4 24" stroke="#d44a33" strokeWidth="5" strokeLinecap="round" />
        {/* Resting arm */}
        <path d="M152 236c-46 14-74 50-70 96 1 14 20 14 22 0 4-28 24-46 54-54Z" fill="#8a6043" />
        {/* Face */}
        <path d="M168 196c12-12 30-14 44-6M268 190c14-8 32-6 44 6" stroke="#4f7d40" strokeWidth="13" strokeLinecap="round" fill="none" />
        <g className="mina-blink">
          <ellipse cx="194" cy="224" rx="15" ry="17" fill="#fffaf0" />
          <ellipse cx="286" cy="224" rx="15" ry="17" fill="#fffaf0" />
          <circle cx="197" cy="226" r="9" fill="#2a1a12" />
          <circle cx="283" cy="226" r="9" fill="#2a1a12" />
          <circle cx="200" cy="222" r="3.2" fill="#fff" />
          <circle cx="286" cy="222" r="3.2" fill="#fff" />
        </g>
        <path d="M222 232c-4 18 0 32 18 32s22-14 18-32Z" fill="#a87650" />
        <ellipse cx="172" cy="256" rx="15" ry="9" fill="#e8785a" opacity=".5" />
        <ellipse cx="308" cy="256" rx="15" ry="9" fill="#e8785a" opacity=".5" />
        <path d="M218 280c12 14 32 14 44 0" stroke="#3b2418" strokeWidth="6" strokeLinecap="round" fill="none" />
        {/* Moustache of fine roots */}
        <path d="M240 266c-18-8-40 0-52 24 16-6 24-2 30 4 8-4 16-14 22-28 6 14 14 24 22 28 6-6 14-10 30-4-12-24-34-32-52-24Z" fill="#e9d5ae" />
        {/* Crown */}
        <g className="cast-crown">
          {CROWN.map(([x, y, r, shade]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={SHADES[shade]} />
          ))}
          <g fill="#d9552f">
            <circle cx="132" cy="150" r="7" />
            <circle cx="262" cy="140" r="7" />
            <circle cx="346" cy="146" r="7" />
            <circle cx="236" cy="28" r="7" />
          </g>
        </g>
        {/* Arm with the glass, in front of the leaves */}
        <g className="mina-wave">
          <path d="M328 262c40 8 72 4 96-20 12-12 26 2 18 16-22 38-66 54-118 44Z" fill="#8a6043" />
          <path d="M430 252l6-34" stroke="#6b4731" strokeWidth="12" strokeLinecap="round" />
          <circle cx="440" cy="176" r="42" fill="#dff3fa" fillOpacity=".7" stroke="#e0a92f" strokeWidth="10" />
          <path d="M416 166c4-11 13-18 24-20" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" />
        </g>
      </g>
    </svg>
  );
}
