/** Who looks after which part of the app, and what they tell you about it. */
export type MascotName = "mina" | "bargad" | "megha" | "genda" | "dabba";

export const MASCOTS: Record<MascotName, { name: string; job: string; href: string }> = {
  mina: { name: "Mina", job: "brings your day together", href: "/home" },
  genda: { name: "The Gendas", job: "sort the headlines", href: "/newsStory" },
  bargad: { name: "Bargad", job: "digs into companies", href: "/stockResearch" },
  dabba: { name: "Dabba", job: "answers your questions", href: "/chat" },
  megha: { name: "Megha", job: "flies news to your inbox", href: "/newsletters" },
};

export type Guide = {
  mascot: MascotName;
  /** Short line under the entry in menus. */
  hint: string;
  title: string;
  tips: readonly string[];
};

/** Longest matching path wins. */
const GUIDES: Record<string, Guide> = {
  "/home": {
    mascot: "mina",
    hint: "Brief, watchlist and trending",
    title: "Your day in one place",
    tips: [
      "Your morning brief can be read or played aloud.",
      "Add a stock to your watchlist to follow its peers, owners and coming dividends.",
    ],
  },
  "/news": {
    mascot: "genda",
    hint: "Make a briefing for any day",
    title: "Tell us what to look for",
    tips: [
      "Pick a date, a place and your topics. We search, check sources and write the stories.",
      "A briefing takes about 5 minutes. You can leave the page while it runs.",
    ],
  },
  "/newsStory": {
    mascot: "genda",
    hint: "Read what others found",
    title: "Stories with their sources",
    tips: [
      "Open a story, then select a marked sentence to read the passage behind it.",
      "Your upvote helps a story reach more readers.",
    ],
  },
  "/newsStory/saved": {
    mascot: "genda",
    hint: "Stories you made in chat",
    title: "Stories you made",
    tips: ["Ask for a story in chat and it lands here, as a draft or published."],
  },
  "/newsStory/bookmarks": {
    mascot: "genda",
    hint: "Kept for later",
    title: "Kept for later",
    tips: ["Press Save on any community story to keep it here."],
  },
  "/newsletters": {
    mascot: "megha",
    hint: "Briefings by email",
    title: "News on your schedule",
    tips: [
      "Choose topics, a place and a time. Your briefing arrives by email.",
      "Send test emails you a sample, so you can check it before the first real one.",
    ],
  },
  "/chat": {
    mascot: "dabba",
    hint: "Ask, compare and dig deeper",
    title: "Ask anything about the news",
    tips: [
      "Try “Why did this stock fall today?” or paste a headline.",
      "A question that needs research takes about 3 minutes, and you can watch each step.",
    ],
  },
  "/stockResearch": {
    mascot: "bargad",
    hint: "A full report on a stock",
    title: "A full report on one stock",
    tips: [
      "Pick a stock, choose what matters to you, and get a cited report in a few minutes.",
      "Reports are information, not investment advice.",
    ],
  },
  "/MfResearch": {
    mascot: "bargad",
    hint: "A full report on a fund",
    title: "A full report on one fund",
    tips: [
      "Pick a mutual fund and get a cited report in a few minutes.",
      "Reports are information, not investment advice.",
    ],
  },
  "/etfResearch": {
    mascot: "bargad",
    hint: "Look up an ETF",
    title: "Find an ETF",
    tips: ["Search by name or symbol to see where it trades."],
  },
  "/search": {
    mascot: "bargad",
    hint: "Stories, chats and reports",
    title: "Search by meaning",
    tips: [
      "Describe it in your own words. An exact title is not needed.",
      "Signed in, you can also ask for one answer written from the results.",
    ],
  },
  "/scripts": {
    mascot: "genda",
    hint: "Turn a story into a video",
    title: "Stories, ready to film",
    tips: ["Open any story and choose Create video script."],
  },
  "/pricing": {
    mascot: "mina",
    hint: "Your plan and payments",
    title: "Free and Pro",
    tips: ["Briefings and chat are free. Pro adds stock and fund reports, and the API."],
  },
  "/settings/developers": {
    mascot: "dabba",
    hint: "API keys and webhooks",
    title: "Build with Newsly",
    tips: ["Create a key here, then follow the API docs to make your first request."],
  },
};

const FALLBACK: Guide = {
  mascot: "mina",
  hint: "",
  title: "Welcome to Newsly",
  tips: ["Read community stories without an account, or sign in to make your own briefing."],
};

export function guideFor(pathname: string): Guide {
  let best = "";
  for (const path of Object.keys(GUIDES)) {
    const matches = pathname === path || pathname.startsWith(`${path}/`);
    if (matches && path.length > best.length) best = path;
  }
  return GUIDES[best] ?? FALLBACK;
}
