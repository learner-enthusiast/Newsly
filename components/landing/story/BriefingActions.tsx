"use client";

import { ROUTES } from "@/lib/landing/content";
import { cn } from "@/lib/utils";
import { SignUpButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";

const BUTTON =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full px-6 py-2.5 text-base font-semibold transition-transform duration-150 active:scale-[.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current";
const PRIMARY = "bg-[#bf3b28] text-white hover:bg-[#a83120]";

export function BriefingActions({
  brief,
  read,
  night = false,
}: {
  brief: string;
  read: string;
  night?: boolean;
}) {
  const { isSignedIn } = useAuth();
  return (
    <div className="flex flex-wrap gap-3">
      {isSignedIn ? (
        <Link href={ROUTES.newsletterCreate} className={cn(BUTTON, PRIMARY)}>
          {brief}
        </Link>
      ) : (
        <SignUpButton
          mode="modal"
          forceRedirectUrl={ROUTES.newsletterCreate}
          signInForceRedirectUrl={ROUTES.newsletterCreate}
        >
          <button type="button" className={cn(BUTTON, PRIMARY)}>
            {brief}
          </button>
        </SignUpButton>
      )}
      <Link
        href={ROUTES.news}
        className={cn(
          BUTTON,
          night
            ? "bg-white/15 text-white hover:bg-white/25"
            : "bg-[#fffaf0] text-[#17304a] hover:bg-white",
        )}
      >
        {read}
      </Link>
    </div>
  );
}
