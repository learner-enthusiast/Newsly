import {
  LANDING_FOOTER_LINKS,
  LANDING_SOCIAL_LABELS,
  SIGNED_IN_FOOTER_LINKS,
} from "@/components/landing/LandingFooter";
import { FooterCast } from "@/components/mascots/FooterCast";
import { Show } from "@clerk/nextjs";
import Link from "next/link";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative isolate shrink-0 bg-[#d3edf5] text-[#17304a] dark:bg-[#203765] dark:text-[#fff6e2]">
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 -z-10 h-[72%] w-full"
      >
        <path d="M0 34C240 0 480 6 760 20s470 6 680-10v110H0Z" className="fill-[#8fbf62] dark:fill-[#24505a]" />
        <path d="M0 62c300-26 620-18 900-6s400 2 540-12v76H0Z" className="fill-[#aed37c] dark:fill-[#1b3f49]" />
      </svg>
      <div className="landing-section flex flex-col pt-1.5 pb-1.5 sm:pt-2 sm:pb-3">
        <FooterCast />
        <div className="mt-1 flex items-center justify-between gap-4 max-sm:justify-center sm:mt-2">
          <p className="text-xs max-sm:hidden">© {year} Newsly. All rights reserved.</p>
          <nav
            className="flex flex-wrap gap-x-5 gap-y-2 max-sm:justify-center max-sm:gap-x-4 max-sm:gap-y-1"
            aria-label="Footer"
          >
            {LANDING_FOOTER_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-sm font-medium hover:underline max-sm:text-xs"
              >
                {link.label}
              </Link>
            ))}
            <Show when="signed-in">
              {SIGNED_IN_FOOTER_LINKS.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="text-sm font-medium hover:underline max-sm:text-xs"
                >
                  {link.label}
                </Link>
              ))}
            </Show>
          </nav>
          <div
            className="flex flex-wrap gap-3 text-sm max-lg:hidden"
            aria-label="Social media (links coming soon)"
          >
            {LANDING_SOCIAL_LABELS.map((label) => (
              <span
                key={label}
                className="cursor-default"
                title={`${label} — link coming soon`}
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
