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
    note: "\"The Cyber Swiss Army Knife\": encoding, encryption, compression and data analysis. Operations are dragged into a recipe that runs as you type, the recipe and input fit in the link (#recipe=...&input=...), and the README says none of the input \"is ever sent to the CyberChef web server\". Apache-2.0, about 37,000 stars."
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

**What else people pay for.** Sorted by the person and the moment they get stuck, because that moment is when people pay. The catches are the common ones, not checked site by site.

*Someone filling in a form before a deadline*

- **Shrink a photo or a signature to an exact size.** Exam and job forms ask for a photo and a signature under a set number of kilobytes, at set pixel sizes. People pay a shop, or fight an ad-covered site, to get there.
- **Passport and visa photos.** Crop to a country's size and head position, whiten the background, and lay six on one sheet, so a photo shop prints all of them for the price of one print.
- **Compress a PDF under an upload limit.** Portals reject anything over a few megabytes, and free PDF sites often cap how many files a day.
- **Sign a PDF.** Draw a signature once and place it. E-signature services sell a monthly plan for what is often a single signature.
- **Type onto a scanned form.** Fill in a form that only ever existed as a scan.
- **Phone photos of pages, into one clean PDF.** Straighten, crop, turn to black and white. Free scanner apps stamp their name on it.

*A student*

- **Citations in the right style** from a link or a DOI, without the ads.
- **A lecture recording, as text.** Transcription is sold by the minute, and a speech model can now run in the browser, slowly.
- **A PDF, read aloud.** The browser already has voices.
- **Flashcards and printable quizzes** from a page of notes.

*Someone looking for a job*

- **A CV that downloads as a PDF.** The usual catch: building it is free and downloading it is not.
- **A CV against a job post.** Which words from the post are missing from the CV. It's the diff checker again, pointed at something people care about.

*A freelancer or a small shop*

- **Invoices and receipts** with their own logo, as a PDF, with no watermark.
- **A QR code that never expires.** Some free QR makers point the code through their own server, and it stops working when the trial ends. A plain QR code holds the link itself and works for as long as the link does.
- **A menu or price list page** for a small restaurant, for that QR code to open.
- **A product photo without its background.** Free versions often give a small image and charge for the full size.
- **A video trimmed and compressed** to fit WhatsApp or an email. Free editors stamp a watermark.
- **Two spreadsheets compared**, or one cleaned of duplicate rows. Diffchecker's free plan limits its Excel comparison as well.

*A family, or a group of friends*

- **A bill or a trip split** between people who paid different amounts.
- **A committee tracked.** The rotating savings pool, common across South Asia and much of the world: who has paid this month, and whose turn it is to take the pot.
- **Wedding and event invitations** without paying for each template.
- **iPhone photos (HEIC) turned into JPGs** for the person whose computer won't open them.

*Anyone, for privacy*

- **A photo's location removed** before it is posted.
- **Text blacked out in a PDF properly**, so the words under the box are gone and not just covered.
- **A file locked with a password** before it is sent.

**The shapes of the paywall.** Going down the list, the catch takes a handful of forms:

- a one-time job sold as a monthly plan (signing one PDF)
- free to make, paid to take away (the CV, the full-size photo)
- a watermark on your own work (scans, videos)
- a daily limit (PDF tools)
- something that quietly stops working (the QR code)
- ads around the thing you came for

The first two hurt most, because people meet them at a deadline and pay to get past it.

**Recipes, the way CyberChef chains them.** CyberChef is worth copying in one way above all. You drag operations into a recipe, it runs them in order on your input every time something changes, and the whole recipe fits in a link, so it can be shared. All of it runs in the browser. It is Apache-2.0, so the code can be built on, though not its name.

Everyday jobs are chains too:

- a visa photo: remove the background, crop to the country's size, whiten, shrink under the form's limit
- a job application: the CV as a PDF, compressed under the portal's limit, renamed the way the portal asks
- a scanned form: photos into one PDF, straightened, black and white, signed, compressed
- a product listing: background removed, cropped square, resized, compressed

What CyberChef asks of its user is the problem. It starts from an empty recipe and a long list of operations named for what they do to data, like XOR and Base64. The everyday version would start from the job: someone picks "passport photo for a Schengen visa" and the chain is already built, shown as steps they can see and change. Because a recipe lives in a link, each one can also be its own page, titled in the words people search for, which is what the search problem below needs.

**If I started tomorrow.** Three tools that run entirely in the browser, are needed at a deadline, and sit behind one of those catches: a photo and signature shrunk to the form's exact size, a passport photo sheet, and signing a PDF.

**What I'd want to know first.**

- Which paid tools do people search for most, and which of their paid features could run entirely in the browser? Comparing two texts, converting a file or merging PDFs can. Saving and sharing need a server, and a server costs money every month.
- Free collections already exist: IT-Tools, CyberChef and OmniTools are open source and well known among developers. I write code for a living and had never heard of CyberChef or OmniTools, so the person filling in a form almost certainly hasn't. Do the people I have in mind ever find them? My guess is that someone who types "compress pdf to 200kb" into Google lands on a paid site, but that is a guess to check.
- For a small job like comparing two texts, do people now just paste both into a chatbot instead of looking for a tool?

**The hard part.** Building got cheap, but being found didn't. Search is how the person in the itch arrives, and the sites at the top have years of links behind them. When an AI summary sits above the results, people click a normal result less often: Pew measured 8% of visits against 15% in 2025, in the US. A search for a tool may lose less, since a summary can't compare two texts for anyone, but I haven't seen that measured. Someone in a hurry types the task ("passport photo 35x45", "compare two texts") and uses the first page that works without signing up. Search matches pages to those words, so each tool needs a page of its own, named in them. A collection under one name, like CyberChef, says nothing about the task someone typed.

**What keeps free free.** A tool that runs entirely in the browser is a static page, so it costs almost nothing to host and doesn't need ads to pay for itself. It is also private. Diffchecker promises "your files never leave your device" only on its paid desktop plans, and a browser-only tool could promise that to everyone. That could be the reason someone picks it.

**Where it sits.** The pages on [Built](/built) are already plain HTML, CSS and JavaScript that run without a server. This would be the same kind of work, made for someone who needs the tool rather than to help me understand something.

Not fleshed out yet. This is a spark.
