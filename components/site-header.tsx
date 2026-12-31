"use client";

import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { MobileAppNav } from "@/components/nav/MobileAppNav";
import { ProGatedNavLink } from "@/components/nav/ProGatedNavLink";
import { ThemeToggle } from "@/components/nav/ThemeToggle";
import { SIGNED_IN_APP_NAV } from "@/components/nav/signedInAppNav";
import { Code, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteHeader() {
  const pathname = usePathname();

  // `/` is the full-bleed landing with its own navbar.
  if (pathname === "/") return null;

  return (
    <header className="sticky top-0 z-50 shrink-0 border-b border-border/20 bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="landing-section flex items-center gap-3 py-3 max-sm:gap-1.5 max-sm:py-2 sm:gap-4 sm:py-4">
        <Show when="signed-in">
          <MobileAppNav />
        </Show>
        <Link href="/" className="font-brand shrink-0 text-xl whitespace-nowrap text-foreground sm:text-2xl">
          Newsly
        </Link>

        <Show when="signed-in">
          <nav
            className="hidden flex-1 items-center justify-center gap-5 md:flex"
            aria-label="App"
          >
            {SIGNED_IN_APP_NAV.map((item) =>
              item.proOnly ? (
                <ProGatedNavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                />
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={item.match(pathname) ? "page" : undefined}
                  className={
                    item.match(pathname)
                      ? "text-sm font-medium text-foreground"
                      : "text-sm text-muted-foreground transition-colors hover:text-foreground"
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
            className="inline-flex size-9 items-center justify-center rounded-md text-foreground transition-colors hover:bg-muted"
          >
            <Search className="size-4" aria-hidden />
          </Link>
          <ThemeToggle />
          <Show when="signed-out">
            <SignInButton mode="modal">
              <button
                type="button"
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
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
