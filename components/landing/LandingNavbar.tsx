"use client";

import { LandingMobileMenu } from "@/components/landing/LandingMobileMenu";
import { NAV_COPY, NAV_LINKS, ROUTES } from "@/lib/landing/content";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { Menu } from "lucide-react";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";

const MENU_ID = "landing-mobile-menu";
const LINK =
  "rounded-sm text-base font-medium underline-offset-8 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current";

export function LandingNavbar() {
  const { isSignedIn } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <nav
      aria-label={NAV_COPY.mainNav}
      className="absolute inset-x-0 top-0 z-50 mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-5 text-[#17304a] sm:px-8 sm:py-7"
    >
      <Link href={ROUTES.landing} aria-current="page" className="font-brand text-3xl leading-none">
        Newsly
      </Link>
      <ul className="hidden items-center gap-8 lg:flex">
        {NAV_LINKS.filter((link) => !link.active).map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={LINK}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-5">
        {isSignedIn ? (
          <Link href={ROUTES.app} className={LINK}>
            {NAV_COPY.openApp}
          </Link>
        ) : (
          <SignInButton mode="modal">
            <button type="button" className={`cursor-pointer ${LINK}`}>
              {NAV_COPY.signIn}
            </button>
          </SignInButton>
        )}
        <button
          ref={openerRef}
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label={NAV_COPY.openMenu}
          aria-expanded={menuOpen}
          aria-controls={MENU_ID}
          className="-mr-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-current lg:hidden"
        >
          <Menu className="size-6" aria-hidden />
        </button>
      </div>
      <LandingMobileMenu
        id={MENU_ID}
        open={menuOpen}
        onClose={closeMenu}
        returnFocusRef={openerRef}
        isSignedIn={Boolean(isSignedIn)}
      />
    </nav>
  );
}
