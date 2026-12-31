import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";

/** Related searches from a finished briefing. Each opens the form with that focus. */
export function BriefingIdeas({
  ideas,
  title,
  onPick,
  className,
}: {
  ideas: string[];
  title: string;
  /** On the form itself, fills in the focus instead of navigating. */
  onPick?: (idea: string) => void;
  className?: string;
}) {
  if (ideas.length === 0) {
    return null;
  }
  const chip = cn(
    buttonVariants({ variant: "outline", size: "sm" }),
    "h-auto min-h-8 max-w-full rounded-full py-1 text-left whitespace-normal",
  );
  return (
    <section aria-label={title} className={className}>
      <p className="mb-2 text-sm font-medium">{title}</p>
      <ul className="flex flex-wrap gap-2">
        {ideas.map((idea) => (
          <li key={idea} className="max-w-full">
            {onPick ? (
              <button type="button" className={chip} onClick={() => onPick(idea)}>
                {idea}
              </button>
            ) : (
              <Link className={chip} href={`/news?${new URLSearchParams({ focus: idea })}`}>
                {idea}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
