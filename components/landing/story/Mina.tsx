import { cn } from "@/lib/utils";

type MinaProps = {
  /** `fly` spreads the wings, `perch` folds them. */
  pose?: "fly" | "perch";
  /** What she holds or wears besides her scarf and satchel. */
  prop?: "glasses" | "letter";
  /** Turns her to face the other way. */
  flip?: boolean;
  className?: string;
};

/**
 * Mina, Newsly's courier: a common myna with a red scarf and a satchel of news.
 * Decorative, so screen readers skip her. Idle movement is CSS (`mina-*` in
 * `globals.css`) and stops for visitors who prefer reduced motion. Gradients live
 * once per page in `MinaPaint`.
 */
export function Mina({ pose = "perch", prop, flip = false, className }: MinaProps) {
  const flying = pose === "fly";
  return (
    <svg
      viewBox="0 0 440 420"
      aria-hidden="true"
      focusable="false"
      data-mina
      className={cn("overflow-visible", flip && "-scale-x-100", className)}
    >
      <g className={flying ? "mina-hover" : "mina-breathe"}>
        {/* Tail */}
        <path d="M126 292C92 312 62 344 44 382c28 2 62-8 86-26l40-34Z" fill="#33211a" />
        <path d="M44 382c10-6 22-10 34-10M66 384c14-6 28-10 42-16" stroke="#fff6e2" strokeWidth="7" strokeLinecap="round" />
        {/* Far wing */}
        {flying ? (
          <g className="mina-wing-far">
            <path d="M262 214C292 160 338 104 398 78c4 26-2 46-10 62 8-2 16-2 22 0-8 24-22 40-38 52 8 0 14 2 18 6-26 30-74 50-114 48Z" fill="#4a2f23" />
            <path d="M318 176c18-20 40-38 66-50M322 202c18-10 36-18 58-22" stroke="#fff6e2" strokeWidth="9" strokeLinecap="round" />
          </g>
        ) : null}
        {/* Feet */}
        <g stroke="#e8a52c" strokeWidth="9" strokeLinecap="round" fill="none">
          {flying ? (
            <path d="M182 360c-8 12-18 18-30 22M182 360c-4 14-8 22-14 30M228 366c-8 12-16 18-28 24M228 366c-2 12-6 22-10 30" />
          ) : (
            <path d="M186 356v34M186 390l-20 10M186 390l4 12M186 390l22 8M242 356v34M242 390l-20 10M242 390l4 12M242 390l22 8" />
          )}
        </g>
        {/* Body */}
        <path d="M214 112c74 0 112 70 112 140 0 74-50 116-114 116S96 324 96 254c0-76 46-142 118-142Z" fill="url(#mina-body)" />
        <path d="M250 214c44 6 62 40 54 80-8 42-46 68-88 68-34 0-58-16-62-46-6-46 40-108 96-102Z" fill="url(#mina-belly)" />
        <g stroke="#d9b98a" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".75">
          <path d="M212 286q8 8 16 0M244 274q8 8 16 0M232 308q8 8 16 0M264 300q8 8 16 0M206 328q8 8 16 0" />
        </g>
        {/* Head */}
        <path d="M232 34c60 0 98 40 98 90 0 54-42 88-98 88-62 0-104-34-104-88 0-50 44-90 104-90Z" fill="url(#mina-head)" />
        <path d="M196 44c-10-16-10-30-2-42 6 12 14 18 24 22 0-10 4-18 12-24 4 14 12 24 22 34Z" fill="#241a1c" />
        <path d="M160 82c14-22 40-34 70-34" stroke="#6b5257" strokeWidth="8" strokeLinecap="round" fill="none" opacity=".6" />
        {/* Face: the myna's yellow eye patches */}
        <path d="M168 122c0-24 18-36 38-36s34 14 34 36-14 40-34 40-38-14-38-40Z" fill="#f4c94f" />
        <path d="M264 122c0-22 12-36 30-36s30 14 30 34c0 24-12 40-30 40s-30-16-30-38Z" fill="#f4c94f" />
        <g className="mina-blink">
          <ellipse cx="208" cy="122" rx="23" ry="26" fill="#fffdf6" />
          <ellipse cx="294" cy="121" rx="20" ry="25" fill="#fffdf6" />
          <g data-mina-pupils>
            <circle cx="213" cy="124" r="15" fill="#1d1416" />
            <circle cx="296" cy="123" r="14" fill="#1d1416" />
            <circle cx="219" cy="117" r="5.5" fill="#fff" />
            <circle cx="301" cy="116" r="5" fill="#fff" />
            <circle cx="208" cy="130" r="2.6" fill="#fff" opacity=".8" />
            <circle cx="291" cy="129" r="2.4" fill="#fff" opacity=".8" />
          </g>
        </g>
        <ellipse cx="184" cy="162" rx="17" ry="9" fill="#e8785a" opacity=".55" />
        <ellipse cx="318" cy="158" rx="11" ry="8" fill="#e8785a" opacity=".55" />
        {/* Beak */}
        <path d="M236 146c10-12 34-14 48-2 6 5 6 10 0 14-10 7-20 12-28 12-12 0-26-14-20-24Z" fill="#f0a92e" />
        <path d="M238 154c14 6 32 6 48-2" stroke="#b56a16" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M246 164c8 6 18 6 26 0-2 10-8 14-14 14s-11-5-12-14Z" fill="#d9822a" />
        {prop === "glasses" ? (
          <g fill="none" stroke="#7a3b1e" strokeWidth="6">
            <circle cx="208" cy="123" r="33" fill="#dff3fa" fillOpacity=".22" />
            <circle cx="295" cy="122" r="30" fill="#dff3fa" fillOpacity=".22" />
            <path d="M241 119q12-8 24 0M175 116l-32-8" strokeLinecap="round" />
          </g>
        ) : null}
        {/* Scarf */}
        <g className="mina-scarf">
          <path d="M150 208c-36 0-66 14-96 6 10 14 24 20 38 22-14 6-24 14-30 26 36 6 72-8 104-32Z" fill="#b93c2b" />
          <path d="M72 224c26 4 50-2 76-10" stroke="#8f2a1f" strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
        <path d="M138 184c40 30 138 34 184-4 8 10 8 24-2 34-46 32-140 30-184 0-8-10-8-22 2-30Z" fill="#d44a33" />
        <path d="M150 204c44 22 124 22 162 0" stroke="#a83324" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".7" />
        {/* Satchel */}
        <path d="M296 214C262 254 206 292 142 306" stroke="#7a4a26" strokeWidth="11" strokeLinecap="round" fill="none" />
        <g className="mina-satchel">
          <path d="m104 282 20-22 22 14 18-20 20 18v32h-82Z" fill="#fffaf0" stroke="#d8c7a4" strokeWidth="3" strokeLinejoin="round" />
          <path d="M112 280h22M152 270h20" stroke="#a69675" strokeWidth="4" strokeLinecap="round" />
          <path d="M92 292q0-10 10-10h82q10 0 10 10v50q0 16-16 16h-70q-16 0-16-16Z" fill="url(#mina-bag)" />
          <path d="M92 290q0-8 10-8h82q10 0 10 8v14c-28 22-74 22-102 0Z" fill="#a96a35" />
          <circle cx="143" cy="320" r="7" fill="#f4c94f" />
        </g>
        {/* Near wing */}
        {flying ? (
          <g className="mina-wing-near">
            <path d="M170 232C140 178 92 128 26 108c-4 24 4 44 14 58-10-2-18 0-24 4 10 22 26 38 44 48-8 2-14 4-18 10 32 28 86 42 128 34Z" fill="url(#mina-wing)" />
            <path d="M102 192c-18-18-38-32-62-42M100 216c-18-8-36-14-58-16" stroke="#fff6e2" strokeWidth="10" strokeLinecap="round" />
          </g>
        ) : prop === "letter" ? (
          <g className="mina-wave">
            <path d="M304 232c30-2 56-16 74-40 10 14 10 28 4 40 6 0 10 2 12 6-18 30-56 48-92 46Z" fill="url(#mina-wing)" />
            <g transform="rotate(-14 384 176)">
              <rect x="340" y="136" width="92" height="62" rx="5" fill="#fffaf0" stroke="#d8c7a4" strokeWidth="3" />
              <path d="m342 140 44 32 44-32" fill="none" stroke="#d8c7a4" strokeWidth="4" strokeLinejoin="round" />
              <circle cx="386" cy="172" r="9" fill="#d44a33" />
            </g>
          </g>
        ) : (
          <path d="M316 224c26 26 30 78 8 122-26-14-42-46-40-82 1-18 12-34 32-40Z" fill="url(#mina-wing)" />
        )}
      </g>
    </svg>
  );
}

/** The gradients every Mina on the page shares. Render once. */
export function MinaPaint() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" className="absolute">
      <defs>
        <radialGradient id="mina-body" cx=".38" cy=".25" r=".85">
          <stop offset="0" stopColor="#a06a48" />
          <stop offset=".55" stopColor="#7a4c34" />
          <stop offset="1" stopColor="#4d2e21" />
        </radialGradient>
        <radialGradient id="mina-belly" cx=".45" cy=".25" r=".9">
          <stop offset="0" stopColor="#fff4dc" />
          <stop offset="1" stopColor="#e6c799" />
        </radialGradient>
        <radialGradient id="mina-head" cx=".36" cy=".2" r=".95">
          <stop offset="0" stopColor="#57434a" />
          <stop offset=".5" stopColor="#30242a" />
          <stop offset="1" stopColor="#1a1216" />
        </radialGradient>
        <linearGradient id="mina-wing" x1="0" y1="0" x2=".7" y2="1">
          <stop offset="0" stopColor="#4a2c20" />
          <stop offset="1" stopColor="#8a583b" />
        </linearGradient>
        <linearGradient id="mina-bag" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c08045" />
          <stop offset="1" stopColor="#8a5229" />
        </linearGradient>
      </defs>
    </svg>
  );
}
