/** Account links listed after the main nav in the sidebar. */
export const SIGNED_IN_NAV_EXTRA = [
  {
    href: "/pricing",
    label: "Pro & billing",
    match: (p: string) => p === "/pricing" || p.startsWith("/pricing/"),
  },
  {
    href: "/settings/developers",
    label: "Developers",
    match: (p: string) =>
      p === "/settings/developers" || p.startsWith("/settings/developers/"),
  },
] as const;

/** Mobile menu only: the sidebar has no scripts entry (desktop reaches it via the footer). */
export const SCRIPTS_NAV_LINK = {
  href: "/scripts",
  label: "My scripts",
  match: (p: string) => p === "/scripts" || p.startsWith("/scripts/"),
} as const;
