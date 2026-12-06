---
title: "Free versions of the simple tools people pay for online"
kind: make
status: spark
why: "So many tools behind a paywall are basic apps that a lot of people use. With AI they can be built quickly, and better, and given free to the large part of the world that needs them and can't pay."
references:
  - group: "What the paid plan holds back"
    title: "Diffchecker, pricing"
    url: "https://www.diffchecker.com/pricing/"
    note: "Read 7 December 2026. On the free plan, character-level differences, ignoring whitespace, merging and exporting to PDF are limited to 5 or 10 tries a month, and the page shows ads. Pro + Desktop is $15 a user a month. Only the desktop plans promise \"Your files never leave your device\"."
  - group: "Free collections that already exist"
    title: "IT-Tools"
    url: "https://github.com/CorentinTh/it-tools"
    note: "\"Collection of handy online tools for developers.\" Open source (GPL-3.0), about 41,000 stars on GitHub, hosted at it-tools.tech."
  - group: "Free collections that already exist"
    title: "CyberChef, from GCHQ"
    url: "https://github.com/gchq/CyberChef"
    note: "\"The Cyber Swiss Army Knife\": encoding, encryption, compression and data analysis, all in the browser. Apache-2.0, about 37,000 stars."
  - group: "Free collections that already exist"
    title: "OmniTools"
    url: "https://github.com/iib0011/omni-tools"
    note: "Everyday tools that run in the browser, \"No ads, no tracking\". MIT, about 11,000 stars, hosted at omnitools.app."
  - group: "Being found"
    title: "Google users are less likely to click on links when an AI summary appears in the results (Pew Research Center, July 2025)"
    url: "https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/"
    note: "Browsing data from 900 US adults in March 2025: a normal search result was clicked on 8% of visits to pages with an AI summary, against 15% on pages without one. US only, and not about searches for tools."
---

**The itch.** So many apps across the internet that sit behind a paywall are actually very basic apps that a lot of people use. Now that we have AI, it makes less and less sense that we can't make tools like that ourselves, quickly and better, so that they land at the top of Google searches and people have a cheaper way to get something done.

It started with a diff. I searched for an online diff checker, because comparing two random sets of text locally in an IDE is actually awkward. The site I landed on, Diffchecker, also sells premium features that I felt could be offered for free now. So I want to take something like that and make a large collection of tools for people who really need them but don't have the money to pay, which is still a very large part of this world.

**What I'd want to know first.**

- Which paid tools do people search for most, and which of their paid features could run entirely in the browser? Comparing two texts, converting a file or merging PDFs can. Saving and sharing need a server, and a server costs money every month.
- Free collections already exist: IT-Tools, CyberChef and OmniTools are open source and have tens of thousands of stars on GitHub between them. Do the people I have in mind ever find them? My guess is that someone who isn't a developer and types "compare two texts" into Google lands on the paid site, but that is a guess to check.
- For a small job like comparing two texts, do people now just paste both into a chatbot instead of looking for a tool?

**The hard part.** Building got cheap, but being found didn't. Search is how the person in the itch arrives, and the sites at the top have years of links behind them. When an AI summary sits above the results, people click a normal result less often: Pew measured 8% of visits against 15% in 2025, in the US. A search for a tool may lose less, since a summary can't compare two texts for anyone, but I haven't seen that measured.

**What keeps free free.** A tool that runs entirely in the browser is a static page, so it costs almost nothing to host and doesn't need ads to pay for itself. It is also private. Diffchecker promises "your files never leave your device" only on its paid desktop plans, and a browser-only tool could promise that to everyone. That could be the reason someone picks it.

**Where it sits.** The pages on [Built](/built) are already plain HTML, CSS and JavaScript that run without a server. This would be the same kind of work, made for someone who needs the tool rather than to help me understand something.

Not fleshed out yet. This is a spark.
