import { Mascot } from "@/components/mascots/Mascot";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import type { ReactNode } from "react";

/** Full-page message for missing pages and errors. */
export function StatusPage({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto bg-background px-4 py-16 text-center">
      <Mascot who="mina" className="mb-6 w-36" />
      <h1 className="font-display text-3xl font-semibold tracking-tight text-balance">
        {title}
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {action}
        <Link href="/newsStory" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Browse stories
        </Link>
      </div>
    </main>
  );
}
