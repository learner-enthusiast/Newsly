import { Mascot } from "@/components/mascots/Mascot";
import { MASCOTS, type MascotName } from "@/lib/mascots/guide";
import { cn } from "@/lib/utils";
import Link from "next/link";

const LINE_UP: { who: MascotName; size: string }[] = [
  { who: "bargad", size: "w-8 sm:w-16" },
  { who: "genda", size: "w-11 sm:w-20" },
  { who: "mina", size: "w-7 sm:w-13" },
  { who: "dabba", size: "w-6 sm:w-11" },
  { who: "megha", size: "w-11 sm:w-24 mb-1 sm:mb-3" },
];

/** The cast on the hill above the footer links. Each one leads to the page they run. */
export function FooterCast() {
  return (
    <nav aria-label="Meet the crew" className="flex items-end justify-center gap-3 sm:gap-6 [@media(max-height:520px)]:hidden">
      {LINE_UP.map(({ who, size }) => {
        const { name, job, href } = MASCOTS[who];
        return (
          <Link
            key={who}
            href={href}
            aria-label={`${name}: ${job}`}
            className="footer-friend group relative flex items-end rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 scale-90 rounded-xl bg-[#fffaf0] px-3 py-1.5 text-center text-xs leading-snug whitespace-nowrap text-[#17304a] opacity-0 shadow-md transition duration-150 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100"
            >
              <strong>{name}</strong> {job}
            </span>
            <Mascot who={who} className={cn("transition-transform duration-200 group-hover:-translate-y-1.5", size)} />
          </Link>
        );
      })}
    </nav>
  );
}
