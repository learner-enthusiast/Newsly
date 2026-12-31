/**
 * Copy, routes, colours for the illustrated landing at `/`.
 * Change wording or destinations here, not in the components.
 */

export const DARK = "#1D3045";

/** DM Sans, self-hosted through `next/font` (see `lib/fonts.ts`). */
export const FONT_FAMILY = "var(--font-dm-sans), Helvetica, Arial, sans-serif";

export const ROUTES = {
  landing: "/",
  app: "/home",
  news: "/newsStory",
  research: "/stockResearch",
  chat: "/chat",
  newsletters: "/newsletters",
  newsletterCreate: "/newsletters/new",
} as const;
// Sign-in / sign-up are Clerk modals (SignInButton / SignUpButton), not routes.

export const NAV_LINKS = [
  { label: "Newsly", href: ROUTES.landing, active: true },
  { label: "News", href: ROUTES.news, active: false },
  { label: "Research", href: ROUTES.research, active: false },
  { label: "Chat", href: ROUTES.chat, active: false },
  { label: "Newsletters", href: ROUTES.newsletters, active: false },
] as const;

export const NAV_COPY = {
  signIn: "Sign in",
  signUp: "Sign up",
  openApp: "Open app",
  newsletters: "Newsletters",
  menu: "Menu",
  openMenu: "Open menu",
  closeMenu: "Close menu",
  mainNav: "Main",
  mobileNav: "Mobile",
} as const;

export const HERO = {
  title: "Know what moves your money first",
  body: "Mina and her crew read the news from India, the world and your city, check it against its sources, and bring you the few stories that matter.",
  read: "Read today's stories",
  brief: "Get the daily briefing",
} as const;

export const RANK = {
  title: "Hundreds of headlines come in. A few go out.",
  body: "The Gendas rank every story by how much it matters and how well it is sourced. The rest never reaches you.",
  note: "Example headlines",
  /** Most important first. */
  kept: [
    { text: "Repo rate held, so home loan payments stay put", detail: "High impact, 6 sources" },
    { text: "Onion prices climb 12% in a week", detail: "High impact, 4 sources" },
    { text: "New metro line cleared for your city", detail: "Local, 3 sources" },
  ],
  dropped: [
    "Ten gadgets you need today",
    "Actor spotted at airport",
    "Hot stock tips for Friday",
    "This cat can count",
    "One weird saving trick",
    "Celebrity diet secrets",
  ],
} as const;

export const CHECK = {
  title: "See the source behind a sentence",
  body: "Bargad’s roots reach every source. Select a sentence to read the passage it came from. When two sources disagree, you see both.",
  note: "Example story",
  before: "The central bank met on Friday. ",
  claims: [
    {
      text: "It kept the repo rate at 5.25%.",
      passages: [
        { agrees: true, quote: "The committee voted to leave the repo rate at 5.25%.", from: "Central bank statement" },
      ],
    },
    {
      text: "Inflation eased to 3.1% in November.",
      passages: [
        { agrees: true, quote: "Retail inflation eased to 3.1% in November.", from: "A national daily" },
        { agrees: false, quote: "November inflation came in at 3.4%.", from: "A business wire" },
      ],
    },
  ],
} as const;

export const ASK = {
  title: "Ask Dabba anything",
  body: "Follow up in chat, search everything you have read, or ask for a full report on a stock.",
  note: "Example company",
  question: "Why did Acme Bank fall today?",
  answer: "Quarterly profit dropped 18% as bad loans rose. Two of your saved stories cover it.",
  report: { title: "Acme Bank research report", detail: "Prices, results, ratios and news in one document" },
  alert: { change: "-6.0%", text: "On your watchlist: Acme Bank fell after its results" },
} as const;

export const DELIVER = {
  title: "Then Megha flies it to your inbox",
  body: "Choose your topics, your city and a time. Your briefing is there when you wake up.",
  brief: "Get the daily briefing",
  read: "Read today's stories",
} as const;
