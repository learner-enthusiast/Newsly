import type { KnowledgeCard } from "@/services/searchExtras/searchExtrasTypes";

/** Short facts about the company, person or place the question is about. */
export function KnowledgeFactCard({ card }: { card: KnowledgeCard }) {
  return (
    <section
      aria-label={`About ${card.title}`}
      className="rounded-lg border border-border/60 bg-card/95 px-4 py-3 text-sm shadow-paper"
    >
      <p className="font-medium">{card.title}</p>
      {card.type ? <p className="text-xs text-muted-foreground">{card.type}</p> : null}
      {card.description ? (
        <p className="mt-1.5 leading-relaxed">
          {card.description}{" "}
          {card.sourceUrl ? (
            <a
              href={card.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              {card.sourceName ?? "Source"}
            </a>
          ) : null}
        </p>
      ) : null}
      {card.facts.length > 0 ? (
        <dl className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {card.facts.map((fact) => (
            <div key={fact.label} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{fact.label}</dt>
              <dd className="break-words">{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
