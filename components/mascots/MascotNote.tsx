import { Mascot } from "@/components/mascots/Mascot";
import type { MascotName } from "@/lib/mascots/guide";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const SIZE: Record<MascotName, string> = {
  mina: "w-28",
  bargad: "w-28",
  megha: "w-40",
  genda: "w-36",
  dabba: "w-24",
};

/** An empty screen: who is waiting, and what to do next. */
export function MascotNote({
  who,
  children,
  className,
}: {
  who: MascotName;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-4 px-4 py-8 text-center text-sm text-muted-foreground", className)}>
      <Mascot who={who} className={SIZE[who]} />
      <div className="max-w-sm">{children}</div>
    </div>
  );
}
