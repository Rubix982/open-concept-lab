// Tools that are deployed and in use, for /shipped. Each one also has its own page at
// src/pages/shipped/<name>.tsx; the smaller pages made in an afternoon stay on /built.

export type Shipped = {
  name: string; // the page is /shipped/<name>
  title: string;
  url?: string; // where it runs; left out while it is switched off, and then nothing links out
  what: string;
  since: string; // the day it went live, as written
  image: string; // under static/
  // For a tool that runs on your own machine rather than at a URL: what the index says
  // in place of "Live at <host> since <since>", and the label on its outbound link.
  runs?: string;
  open?: string;
};

export const SHIPPED: Shipped[] = [
  {
    name: "national-multi-care",
    title: "National Multi Care Hospital",
    url: "https://nmhnepalgunj.com/",
    what:
      "The website for a multi-specialty hospital in Nepalgunj, Nepal, in English, Nepali and Hindi. " +
      "Almost everyone who opens it arrives on a phone from a search result, often needing something " +
      "urgently, so the phone number, WhatsApp and the ambulance are in thumb reach on every page, and " +
      "the whole homepage weighs 200KB.",
    since: "16 September 2026",
    image: "/img/shipped/national-multi-care/home.jpg",
  },
  {
    name: "advisor-atlas",
    title: "Advisor Atlas",
    what:
      "A map for finding a PhD advisor and a way to pay for the degree, made first for students in " +
      "Pakistan applying abroad. Say what you want to research in your own words; it finds the people " +
      "working on it, who funds them, the labs just starting out, and the scholarships you can apply for.",
    since: "11 October 2026",
    image: "/img/shipped/advisor-atlas/map.jpg",
    runs: "Ran at advisoratlas.fyi from 11 to 20 October 2026, and is paused for now",
  },
  {
    name: "vox",
    title: "Vox",
    url: "https://rubix982.github.io/vox/",
    what:
      "Speak a long instruction instead of typing it, and get back a clean prompt to paste into a " +
      "language model. Whisper transcribes, a small local model shapes the transcript, and an Image tab " +
      "pulls the text out of a screenshot or a photo. It all runs in the browser, on your own machine; " +
      "no audio, text or image leaves it.",
    since: "21 October 2026",
    image: "/img/shipped/vox/shape.jpg",
  },
  {
    name: "prmap",
    title: "prmap",
    url: "https://rubix982.github.io/prmap/",
    what:
      "A map of a pull request, for whoever has to review it. A diff shows what changed; prmap also draws " +
      "the code that calls it, on one page, and marks the calls that no longer fit. It reads Python, " +
      "JavaScript, TypeScript, Go, Java, Rust and C#, and an AI agent can ask it the same questions.",
    since: "13 December 2026",
    image: "/img/shipped/prmap/map-breaks.jpg",
    runs: "Runs on your own computer, public since 13 December 2026; MIT-licensed",
    open: "Try the demo",
  },
  {
    name: "agentic-crafter",
    title: "Agentic Crafter",
    url: "https://github.com/Rubix982/agentic-crafter",
    what:
      "Claude Code skills, called brains, that check work against the books and public sources of a field: " +
      "system design (433 cards), company building (55), coding (38) and diagrams (6). Each card is one " +
      "question worth asking, with its branches, a failure story and a quote checked against its page. Crafter " +
      "puts several brains on one problem at once, and can cut a full design down to what a small team should " +
      "build first.",
    since: "28 November 2026",
    image: "/img/shipped/agentic-crafter/search.jpg",
    runs: "Runs in Claude Code, on your own machine; MIT-licensed",
    open: "Code on GitHub",
  },
  {
    name: "scout",
    title: "Scout",
    url: "https://rubix982.github.io/scout/",
    what:
      "A watch over research and hiring that runs on your own Mac. Each day it reads what labs and " +
      "researchers publish in interpretability, knowledge editing, AI safety and AI ethics, drafts a " +
      "short note, and lists everything on a local page where you pick what is worth writing up. It " +
      "also tracks what a list of companies is hiring for, run over run.",
    since: "8 September 2026",
    image: "/img/shipped/scout/page.jpg",
    runs: "Runs on your own Mac, with a read-only copy online since 26 December 2026",
    open: "Open the public copy",
  },
];
