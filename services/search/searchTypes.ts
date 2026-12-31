export type SearchKind = "story" | "chat" | "report";

export type SearchHit = {
  kind: SearchKind;
  id: string;
  title: string;
  snippet: string;
  href: string;
  /** ISO date. */
  date: string;
};

export type SearchPayload = { hits: SearchHit[] };

export type AskPayload = {
  answer: string;
  /** Numbered as cited in `answer`, starting at 1. */
  sources: SearchHit[];
};
