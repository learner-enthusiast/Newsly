import { Mina } from "@/components/landing/story/Mina";
import { Bargad } from "@/components/mascots/Bargad";
import { Dabba } from "@/components/mascots/Dabba";
import { Genda, Gendas } from "@/components/mascots/Genda";
import { Megha } from "@/components/mascots/Megha";
import type { MascotName } from "@/lib/mascots/guide";
import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

/** The full figure. The Gendas come as a trio. */
export function Mascot({ who, className }: { who: MascotName; className?: string }) {
  switch (who) {
    case "mina":
      return <Mina className={className} />;
    case "bargad":
      return <Bargad className={className} />;
    case "megha":
      return <Megha className={className} />;
    case "genda":
      return <Gendas className={className} />;
    case "dabba":
      return <Dabba className={className} />;
  }
}

/** Crops each figure to its face, in percent of the round frame. */
const FACE: Record<MascotName, CSSProperties> = {
  mina: { width: "170%", left: "-43%", top: "3%" },
  bargad: { width: "190%", left: "-45%", top: "-36%" },
  megha: { width: "300%", left: "-188%", top: "-42%" },
  genda: { width: "118%", left: "-9%", top: "-3%" },
  dabba: { width: "170%", left: "-35%", top: "-20%" },
};

/** A round portrait for menus and chat. Still, unless `lively`. */
export function MascotFace({
  who,
  lively = false,
  className,
}: {
  who: MascotName;
  lively?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      data-still={lively ? undefined : ""}
      className={cn(
        "relative block size-9 shrink-0 overflow-hidden rounded-full bg-[#bfe3f2] dark:bg-[#35538a]",
        className,
      )}
    >
      <span className="absolute block [&_svg]:size-full!" style={FACE[who]}>
        {who === "genda" ? <Genda /> : <Mascot who={who} />}
      </span>
    </span>
  );
}
