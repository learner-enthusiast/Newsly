"use client";

import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import { MinaPaint } from "@/components/landing/story/Mina";
import { HeaderGuide } from "@/components/mascots/HeaderGuide";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { MobileAppNav } from "@/components/nav/MobileAppNav";
import { ProGatedNavLink } from "@/components/nav/ProGatedNavLink";
import { ThemeToggle } from "@/components/nav/ThemeToggle";
import { SIGNED_IN_APP_NAV } from "@/components/nav/signedInAppNav";
import { Code, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ACTIVE =
  "rounded-full bg-[#fffaf0] px-2.5 py-1 text-sm font-semibold whitespace-nowrap text-[#17304a]";
const NAV_IDLE =
  "rounded-full px-2.5 py-1 text-sm whitespace-nowrap text-foreground transition-colors hover:bg-white/50 dark:hover:bg-white/15";

export function SiteHeader() {
  const pathname = usePathname();

  // `/` is the full-bleed landing with its own navbar.
  if (pathname === "/") return null;

  return (
    <header className="sticky top-0 z-50 shrink-0 bg-linear-to-b from-[#9fd5f0] to-[#d3edf5] text-[#17304a] dark:from-[#0f1c3d] dark:to-[#203765] dark:text-[#fff6e2]">
      <MinaPaint />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-70 dark:opacity-10">
        <img src="/landing/painted/v1/cloud-small.webp" alt="" className="banner-cloud absolute top-0 left-[38%] w-32 max-w-none xl:hidden" />
        <img src="/landing/painted/v1/cloud-wide.webp" alt="" className="banner-cloud absolute top-3 right-[4%] w-56 max-w-none xl:right-0 xl:w-40" />
      </div>
      <div className="landing-section relative flex items-center gap-3 py-2.5 max-sm:gap-2 max-sm:py-2 sm:gap-4">
        <Show when="signed-in">
          <MobileAppNav />
        </Show>
        <Link href="/" className="font-brand shrink-0 text-xl whitespace-nowrap text-foreground sm:text-2xl">
          Newsly
        </Link>
        <HeaderGuide />

        <Show when="signed-in">
          <nav
            className="hidden flex-1 items-center justify-center gap-1 xl:flex"
            aria-label="App"
          >
            {SIGNED_IN_APP_NAV.map((item) =>
              item.proOnly ? (
                <ProGatedNavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  className="rounded-full px-2.5 py-1 whitespace-nowrap"
                  activeClassName={NAV_ACTIVE}
                  inactiveClassName={NAV_IDLE}
                />
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={item.match(pathname) ? "page" : undefined}
                  className={
                    item.match(pathname)
                      ? NAV_ACTIVE
                      : NAV_IDLE
                  }
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>
        </Show>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <Link
            href="/search"
            aria-label="Search"
            aria-current={pathname === "/search" ? "page" : undefined}
            className="inline-flex size-9 items-center justify-center rounded-md transition-colors hover:bg-white/50 dark:hover:bg-white/15"
          >
            <Search className="size-4" aria-hidden />
          </Link>
          <ThemeToggle />
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button
                type="button"
                className="text-sm font-medium hover:underline"
              >
                Sign in
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button variant="brand" size="sm" className="hidden sm:inline-flex">
                Sign up
              </Button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <NotificationBell />
            <UserButton>
              <UserButton.MenuItems>
                <UserButton.Link
                  label="Developers"
                  href="/settings/developers"
                  labelIcon={<Code className="size-4" />}
                />
              </UserButton.MenuItems>
            </UserButton>
          </Show>
        </div>
      </div>
    </header>
  );
}
