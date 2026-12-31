import { Mascot } from "@/components/mascots/Mascot";
import type { MascotName } from "@/lib/mascots/guide";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const PAINTED = "/landing/painted/v1";

/** Wide figures need more room than tall ones to look the same size. */
const SIZE: Record<MascotName, string> = {
  mina: "w-24 sm:w-40",
  bargad: "w-24 sm:w-40",
  megha: "w-28 sm:w-56 mb-5 sm:mb-6",
  genda: "w-28 sm:w-52",
  dabba: "w-20 sm:w-32",
};

/** The painted band at the top of an app page: its title, what it is for, and who runs it. */
export function PageBanner({
  who,
  title,
  lead,
  above,
  children,
  className,
}: {
  who: MascotName;
  title: ReactNode;
  lead?: ReactNode;
  /** A back link or breadcrumb. */
  above?: ReactNode;
  /** Buttons or badges under the text. */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "relative isolate mb-6 flex min-h-44 items-start overflow-hidden rounded-3xl bg-linear-to-b from-[#9fd5f0] to-[#eaf6f3] to-80% pt-5 pb-16 pl-5 text-[#17304a] sm:min-h-52 sm:pt-7 sm:pb-22 sm:pl-8 dark:from-[#101f42] dark:to-[#35538a] dark:text-[#fff6e2]",
        className,
      )}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <img src={`${PAINTED}/cloud-small.webp`} alt="" className="banner-cloud absolute -top-2 right-[24%] w-40 max-w-none max-sm:hidden opacity-80 dark:opacity-15" />
        <img src={`${PAINTED}/meadow.webp`} alt="" loading="lazy" className="absolute bottom-0 left-0 h-18 w-full sm:h-24 max-w-none object-cover object-top dark:hidden" />
        <img src={`${PAINTED}/meadow-night.webp`} alt="" loading="lazy" className="absolute bottom-0 left-0 hidden h-18 w-full sm:h-24 max-w-none object-cover object-top dark:block" />
      </div>
      <div className="min-w-0 flex-1">
        {above ? <div className="mb-2 text-sm">{above}</div> : null}
        <h1 className="font-brand text-2xl leading-tight! text-balance sm:text-4xl">{title}</h1>
        {lead ? <div className="mt-2 max-w-xl text-sm leading-relaxed sm:text-base">{lead}</div> : null}
        {children ? <div className="mt-4 flex flex-wrap items-center gap-2">{children}</div> : null}
      </div>
      <div className="mt-auto -mb-12 shrink-0 self-end pr-3 pl-2 sm:-mb-17 sm:pr-8">
        <Mascot who={who} className={SIZE[who]} />
      </div>
    </header>
  );
}
