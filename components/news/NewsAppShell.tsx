"use client";

import { NavEntry, navEntryClass } from "@/components/nav/NavEntry";
import { ProGatedSidebarLink } from "@/components/nav/ProGatedSidebarLink";
import { SIGNED_IN_APP_NAV } from "@/components/nav/signedInAppNav";
import {
  SIGNED_IN_NAV_EXTRA as SIDEBAR_EXTRA,
} from "@/components/nav/appNavLinks";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type NewsAppShellProps = {
  children: ReactNode;
};

export function NewsAppShell({ children }: NewsAppShellProps) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-0 flex-1 bg-background">
      <aside className="hidden w-64 shrink-0 flex-col overflow-y-auto border-r border-border/40 bg-card/40 lg:flex">
        <div className="flex flex-col gap-1 p-3">
          {SIGNED_IN_APP_NAV.map((item) => {
            const active = item.match(pathname);
            if (item.proOnly) {
              return (
                <ProGatedSidebarLink
                  key={item.href}
                  item={item}
                  active={active}
                />
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                className={navEntryClass(active)}
              >
                <NavEntry href={item.href} label={item.label} />
              </Link>
            );
          })}
          {SIDEBAR_EXTRA.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={navEntryClass(active)}
              >
                <NavEntry href={item.href} label={item.label} />
              </Link>
            );
          })}
        </div>
      </aside>

      <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-0">
        <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
