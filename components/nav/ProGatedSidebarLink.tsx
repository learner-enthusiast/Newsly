"use client";

import { ProBadge } from "@/components/billing/ProBadge";
import { NavEntry, navEntryClass } from "@/components/nav/NavEntry";
import type { SignedInAppNavItem } from "@/components/nav/signedInAppNav";
import { useIsProSubscriber } from "@/hooks/useIsProSubscriber";
import { cn } from "@/lib/utils";
import Link from "next/link";

type ProGatedSidebarLinkProps = {
  item: SignedInAppNavItem;
  active: boolean;
};

export function ProGatedSidebarLink({
  item,
  active,
}: ProGatedSidebarLinkProps) {
  const { isPro, isLoading } = useIsProSubscriber();
  const locked = item.proOnly && !isLoading && !isPro;

  if (item.proOnly && isLoading) {
    return (
      <span
        className={cn(navEntryClass(false), "opacity-60")}
        aria-hidden
      >
        <NavEntry href={item.href} label={item.label} />
      </span>
    );
  }

  const inner = (
    <NavEntry href={item.href} label={item.label} badge={locked ? <ProBadge /> : null} />
  );

  if (locked) {
    return (
      <span
        className={cn(navEntryClass(false), "cursor-not-allowed opacity-60")}
        aria-disabled
        title="Newsly Pro required"
      >
        {inner}
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      className={navEntryClass(active)}
    >
      {inner}
    </Link>
  );
}
