import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { unpackNewsClusters } from "@/SERP/newsClusters";
import {
  briefingIdeas,
  chatExtras,
  knowledgeCard,
  newsEvents,
  relatedQuestions,
  storyCoverage,
  storyExtras,
  storyQuestions,
} from "./searchExtras";
import { readChatExtras, readStoryExtras } from "./searchExtrasTypes";

const article = (name: string, link: string, iso_date?: string) => ({
  title: `${name} report`,
  link,
  iso_date,
  source: { name, icon: "https://icons.example/i.png" },
});

const newsPayload = unpackNewsClusters({
  news_results: [
    {
      title: "Rates",
      stories: [
        article("Mint", "https://www.mint.example/rates?utm=1", "2026-12-30T09:00:00Z"),
        article("Reuters", "https://reuters.example/rates", "2026-12-30T07:30:00Z"),
        article("Mint", "https://mint.example/rates-2", "2026-12-30T08:00:00Z"),
        article("Undated", "https://undated.example/rates"),
      ],
    },
    article("Solo", "https://solo.example/a"),
  ],
});

describe("coverage", () => {
  const events = newsEvents([newsPayload, null]);

  it("keeps only events that several articles reported", () => {
    assert.equal(events.length, 1);
    assert.equal(events[0]!.length, 4);
  });

  it("lists each outlet once with its earliest article, undated last", () => {
    const coverage = storyCoverage(["https://mint.example/rates/"], events);
    assert.deepEqual(
      coverage.map((row) => [row.name, row.publishedAt]),
      [
        ["Reuters", "2026-12-30T07:30:00.000Z"],
        ["Mint", "2026-12-30T08:00:00.000Z"],
        ["Undated", null],
      ],
    );
  });

  it("is empty for a story from another event", () => {
    assert.deepEqual(storyCoverage(["https://solo.example/a"], events), []);
  });
});

describe("questions", () => {
  const payload = {
    related_questions: [
      { question: "Why did the RBI hold the repo rate?" },
      { question: "why did the rbi hold the repo rate?" },
      { question: "What is the latest news in India today?" },
      { title: "no question" },
    ],
  };

  it("reads each question once", () => {
    assert.equal(relatedQuestions([payload, {}, null]).length, 2);
  });

  it("keeps questions about the story and drops generic ones", () => {
    assert.deepEqual(
      storyQuestions("RBI keeps repo rate at 5.25% today in India", relatedQuestions([payload])),
      ["Why did the RBI hold the repo rate?"],
    );
  });

  it("saves nothing when the search had nothing", () => {
    assert.equal(storyExtras({ title: "A", summary: "B", sourceUrls: [] }, {}), null);
    assert.equal(chatExtras([{}, null]), null);
  });
});

describe("briefingIdeas", () => {
  it("offers only searches that lead somewhere new", () => {
    assert.deepEqual(
      briefingIdeas([
        {
          search_parameters: { q: "Hyderabad news" },
          related_searches: [
            { query: "Hyderabad news today live" },
            { query: "Hyderabad metro expansion" },
            { query: "hyderabad Metro expansion 2026" },
            { query: "HYD" },
          ],
        },
      ]),
      ["Hyderabad metro expansion"],
    );
  });
});

describe("knowledgeCard", () => {
  it("keeps readable facts and drops links and ids", () => {
    const card = knowledgeCard([
      {},
      {
        knowledge_graph: {
          title: "Acme",
          type: "Bank",
          kgmid: "/m/1",
          description: "A bank.",
          source: { name: "Wikipedia", link: "https://en.wikipedia.org/wiki/Acme" },
          ceo: "A. Person",
          ceo_links: [{ text: "A. Person" }],
          customer_service: "1800 000",
          website: "https://acme.example",
          knowledge_graph_search_link: "https://google.com/x",
        },
      },
    ]);
    assert.deepEqual(card, {
      title: "Acme",
      type: "Bank",
      description: "A bank.",
      sourceName: "Wikipedia",
      sourceUrl: "https://en.wikipedia.org/wiki/Acme",
      facts: [
        { label: "CEO", value: "A. Person" },
        { label: "Customer service", value: "1800 000" },
      ],
    });
  });

  it("reads back what it saves and ignores other shapes", () => {
    const saved = chatExtras([{ related_questions: [{ question: "Why?" }] }]);
    assert.deepEqual(readChatExtras(JSON.parse(JSON.stringify(saved))), saved);
    assert.equal(readChatExtras(null), null);
    assert.equal(readStoryExtras({ coverage: [{ name: "X", url: "javascript:alert(1)" }] }), null);
  });
});
