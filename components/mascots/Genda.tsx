import { cn } from "@/lib/utils";

const TONES = {
  orange: ["#d9641e", "#f08a2c", "#f9b04a"],
  yellow: ["#dba01f", "#f4c13d", "#fbdc78"],
  rust: ["#97301d", "#c14a2b", "#e07647"],
} as const;

export type GendaProps = {
  tone?: keyof typeof TONES;
  /** What this one is busy with. */
  prop?: "slip" | "stamp" | "wave";
  className?: string;
};

/** One of the Gendas, the marigold folk who sort the headlines. Decorative. */
export function Genda({ tone = "orange", prop = "wave", className }: GendaProps) {
  const [outer, middle, inner] = TONES[tone];
  const ring = (count: number, distance: number, rx: number, ry: number, fill: string) =>
    Array.from({ length: count }, (_, i) => (
      <ellipse
        key={`${fill}${i}`}
        cx="80"
        cy={72 - distance}
        rx={rx}
        ry={ry}
        fill={fill}
        transform={`rotate(${(i * 360) / count} 80 72)`}
      />
    ));
  return (
    <svg viewBox="0 0 160 220" aria-hidden="true" focusable="false" className={cn("overflow-visible", className)}>
      <g className="cast-hop">
        <path d="M68 178v26M68 204h-12M92 178v26M92 204h12" stroke="#3e6b35" strokeWidth="7" strokeLinecap="round" fill="none" />
        {/* Leaf coat */}
        <path d="M80 112c26 6 38 34 34 70-10-6-16-4-22 4-4-8-8-10-12-10s-8 2-12 10c-6-8-12-10-22-4-4-36 8-64 34-70Z" fill="#5c8d47" />
        <path d="M80 122v50M80 140l-16 12M80 140l16 12" stroke="#a9cc72" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <path d="M52 146c-14 2-22 10-26 22" stroke="#3e6b35" strokeWidth="7" strokeLinecap="round" fill="none" />
        {prop === "wave" ? (
          <path className="mina-wave" d="M108 146c14-2 24-12 28-28" stroke="#3e6b35" strokeWidth="7" strokeLinecap="round" fill="none" />
        ) : null}
        {prop === "slip" ? (
          <>
            <path d="M108 146c10 4 16 8 22 14" stroke="#3e6b35" strokeWidth="7" strokeLinecap="round" fill="none" />
            <g transform="rotate(-6 80 176)">
              <rect x="22" y="158" width="116" height="34" rx="4" fill="#fffaf0" stroke="#d8c7a4" strokeWidth="2.5" />
              <path d="M34 170h70M34 180h48" stroke="#17304a" strokeWidth="4" strokeLinecap="round" />
            </g>
          </>
        ) : null}
        {prop === "stamp" ? (
          <g className="cast-stamp">
            <path d="M108 146c12 0 20-4 26-10" stroke="#3e6b35" strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M130 118h12v20h-12Z" fill="#a96a35" />
            <rect x="120" y="136" width="32" height="12" rx="3" fill="#bf3b28" />
          </g>
        ) : null}
        {ring(14, 44, 14, 20, outer)}
        {ring(12, 34, 13, 18, middle)}
        {ring(10, 25, 11, 14, inner)}
        <circle cx="80" cy="72" r="30" fill="#fff0cf" />
        <g className="mina-blink">
          <ellipse cx="69" cy="70" rx="4.5" ry="6" fill="#3a2114" />
          <ellipse cx="91" cy="70" rx="4.5" ry="6" fill="#3a2114" />
          <circle cx="70.5" cy="67.5" r="1.7" fill="#fff" />
          <circle cx="92.5" cy="67.5" r="1.7" fill="#fff" />
        </g>
        <ellipse cx="60" cy="80" rx="5" ry="3" fill="#f08a6a" opacity=".7" />
        <ellipse cx="100" cy="80" rx="5" ry="3" fill="#f08a6a" opacity=".7" />
        <path d="M74 81c3 5 9 5 12 0" stroke="#3a2114" strokeWidth="3" strokeLinecap="round" fill="none" />
      </g>
    </svg>
  );
}

/** Three Gendas at work. */
export function Gendas({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex items-end", className)}>
      <Genda tone="yellow" prop="stamp" className="w-[31%]" />
      <Genda tone="orange" prop="slip" className="w-[38%] [--beat:-.35s]" />
      <Genda tone="rust" prop="wave" className="w-[31%] [--beat:-.6s]" />
    </div>
  );
}
