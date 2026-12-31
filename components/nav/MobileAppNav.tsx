"use client";

import { NavEntry, navEntryClass } from "@/components/nav/NavEntry";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ProGatedSidebarLink } from "@/components/nav/ProGatedSidebarLink";
import {
  SCRIPTS_NAV_LINK,
  SIGNED_IN_NAV_EXTRA,
} from "@/components/nav/appNavLinks";
import { SIGNED_IN_APP_NAV } from "@/components/nav/signedInAppNav";
import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type MouseEvent } from "react";

/**
 * Signed-in navigation for phones and tablets: the header nav starts at `xl`, so below
 * that this menu is the main way around the app.
 */
export function MobileAppNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close after following any link inside the menu.
  function onNavigate(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("a")) {
      setOpen(false);
    }
  }

  const extras = [SCRIPTS_NAV_LINK, ...SIGNED_IN_NAV_EXTRA];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-md text-foreground hover:bg-white/50 xl:hidden dark:hover:bg-white/15"
            aria-label="Open menu"
          />
        }
      >
        <Menu className="size-5" aria-hidden />
      </SheetTrigger>
      <SheetContent side="left" className="w-80 gap-0 p-0">
        <SheetHeader className="bg-linear-to-b from-[#9fd5f0] to-[#d3edf5] dark:from-[#0f1c3d] dark:to-[#203765]">
          <SheetTitle className="font-brand text-xl">Newsly</SheetTitle>
        </SheetHeader>
        <nav
          className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3"
          aria-label="App"
          onClick={onNavigate}
        >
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
              <Link key={item.href} href={item.href} className={navEntryClass(active)}>
                <NavEntry href={item.href} label={item.label} />
              </Link>
            );
          })}
          <div className="my-2 border-t border-border/40" />
          {extras.map((item) => {
            return (
              <Link
                key={item.href}
                href={item.href}
                className={navEntryClass(item.match(pathname))}
              >
                <NavEntry href={item.href} label={item.label} />
              </Link>
            );
          })}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
