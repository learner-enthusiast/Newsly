import { cn } from "@/lib/utils";
import { CornerDownRight } from "lucide-react";

/** Questions people search next. One tap asks it. */
export function FollowUpQuestions({
  questions,
  onAsk,
  disabled = false,
  className,
}: {
  questions: string[];
  onAsk: (question: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  if (questions.length === 0) {
    return null;
  }
  return (
    <section className={cn("text-sm", className)} aria-label="People also ask">
      <p className="mb-1 font-medium">People also ask</p>
      <ul className="flex flex-col divide-y divide-border/60">
        {questions.map((question) => (
          <li key={question}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAsk(question)}
              className="flex w-full items-start gap-2 rounded-md py-2 text-left hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
            >
              <CornerDownRight aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              {question}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
