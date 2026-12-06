---
title: "Free versions of the simple tools people pay for online"
kind: make
status: spark
why: "So many paid tools online are simple apps. With AI we can build them quickly, and better, and give them free to the large part of the world that can't pay."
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

**The itch.** So many apps online sit behind a paywall, and a lot of them are really basic. Now that we have AI, it makes less and less sense that we can't build them ourselves, quickly and better, and put them at the top of Google so people have a cheaper way to get things done.

It started with a diff. I needed to compare two bits of text, which is awkward to do in an IDE, so I searched for an online diff checker. The site I landed on, Diffchecker, sells premium features I felt could just be free now. So: a large collection of tools like that, for the people who need them and can't pay. That's still a very large part of the world.

**What people pay for.** Grouped by who gets stuck, and when, because that moment is when they pay. The catches are the common ones, not checked site by site.

*Filling in a form before a deadline*

- **A photo or signature at an exact size.** Exam and job forms want both under so many kilobytes, at set pixels.
- **Passport and visa photos.** Cropped to the country's size, background whitened, six on one sheet so a photo shop prints them for the price of one.
- **A PDF under the upload limit.** Free PDF sites often cap how many a day.
- **Signing a PDF.** E-signature services want a monthly plan for what's often one signature.
- **Typing onto a scanned form.**
- **Phone photos of pages, as one clean PDF.** Free scanner apps stamp their name on it.

*A student*

- **Citations** from a link or a DOI, without the ads.
- **A lecture recording as text.** Sold by the minute, though a speech model can now run in the browser.
- **A PDF read aloud.** The browser already has voices.
- **Flashcards and quizzes** from a page of notes.

*Looking for a job*

- **A CV that downloads.** Building it is free; the PDF isn't.
- **A CV checked against a job post** for the words it's missing. The diff checker again, pointed at something people care about.

*A freelancer or a small shop*

- **Invoices and receipts** with their own logo and no watermark.
- **A QR code that never expires.** Some free makers route the code through their own server and switch it off when the trial ends. A plain QR code just holds the link.
- **A menu page** for a small restaurant, for that QR code to open.
- **A product photo without its background**, at full size. Free versions often give a small one.
- **A video trimmed to fit WhatsApp**, with no watermark.
- **Two spreadsheets compared**, or one cleaned of duplicates. Diffchecker limits this on its free plan too.

*A family, or friends*

- **A bill or a trip split** between people who paid different amounts.
- **A committee tracked.** The rotating savings pool, common across South Asia and much of the world: who's paid this month, and whose turn it is.
- **Wedding and event invitations** without paying per template.
- **iPhone photos turned into JPGs** for whoever can't open HEIC.

*Anyone, for privacy*

- **A photo's location removed** before posting.
- **A PDF redacted properly**, so the text under the black box is really gone.
- **A file locked with a password** before sending.

**How the paywall catches you.** Going down that list, it's the same few tricks:

- a one-time job sold as a monthly plan
- free to make, paid to take away
- a watermark on your own work
- a daily limit
- something that quietly stops working
- ads around the thing you came for

The first two hurt most. People hit them at a deadline and pay just to get past.

**Recipes.** Most of these jobs are really chains. A visa photo is: remove the background, crop, whiten, shrink under the limit. A job application is: CV to PDF, compress, rename the way the portal wants. A scanned form is: photos to PDF, straighten, sign, compress.

CyberChef already works like this. You drag operations into a recipe, it runs them in order as you type, and the whole recipe fits in a link. It's free, it runs in the browser, and its licence lets anyone build on it, just not use the name. But it's made for security people: you start from an empty recipe and a long list of operations like XOR and Base64. The everyday version would start from the job. Pick "passport photo for a Schengen visa" and the chain is already there, as steps you can see and change.

**Being found.** This is the hard part. Building got cheap; being found didn't. Free collections already exist (IT-Tools, CyberChef, OmniTools), and they're well known among developers. I write code for a living and had never heard of two of them, so the person filling in a form hasn't either.

Someone in a hurry types the task ("compress pdf to 200kb", "passport photo 35x45") and uses the first page that works without signing up. So every recipe gets its own page, named in those words. A recipe already lives in a link, so that part comes almost free. AI summaries make it harder: Pew found people clicked a normal result on 8% of visits when a summary sat on top, against 15% without (US, 2025). A summary can't compress your PDF, though, so searches for tools may lose less. I haven't seen that measured.

**What keeps free free.** A tool that runs entirely in the browser is a static page. It costs almost nothing to host and needs no ads. It's private too: Diffchecker promises "your files never leave your device" only on its paid desktop plans, and this could promise it to everyone.

**Where I'd start.** Three recipes, all browser-only, all needed at a deadline: a photo and signature at the form's exact size, a passport photo sheet, and signing a PDF.

**What I don't know yet.**

- Which paid tools do people search for most?
- Do the people I have in mind ever find the free ones, or do they land on a paid site? My guess is the paid site, but it's a guess.
- For small jobs, do people now just ask a chatbot instead?

**Where it sits.** The pages on [Built](/built) are already plain HTML and JavaScript with no server. This is the same kind of work, made for someone who needs the tool instead of to help me understand something.

Not fleshed out yet. This is a spark.
