# Claim-check writeups: how one is made

Since December 2026 the lab publishes one writeup a day that checks a public claim: a launch post, a recipe, a
vendor's numbers. This is the routine that came out of the first six, and the lessons each one taught, so the next
one starts from them. Each lesson says which writeup it came from.

| Date | Writeup | Code |
|---|---|---|
| 2026-12-03 | [Post-quantum library map](https://rubix982.github.io/open-concept-lab/demos/pq-library-map/) | `security/pq-library-map` |
| 2026-12-04 | [What a model download can prove](https://rubix982.github.io/open-concept-lab/demos/model-download-checks/) | `security/model-download-checks` |
| 2026-12-05 | [What a cyber RL recipe's tests can show](https://rubix982.github.io/open-concept-lab/demos/cyber-rl-tests/index.html) | [qwen4-cyber-check](https://github.com/Rubix982/qwen4-cyber-check) |
| 2026-12-06 | [Checking SubQ Savant's launch claims](https://rubix982.github.io/open-concept-lab/demos/subq-savant-check/index.html) | [subq-savant-check](https://github.com/Rubix982/subq-savant-check) |
| 2026-12-07 | [Checking Autofit's Kaggle claims](https://rubix982.github.io/open-concept-lab/demos/autofit-check/index.html) | [autofit-check](https://github.com/Rubix982/autofit-check) |
| 2026-12-08 | [Checking Bending Spoons' 90% AI spend cut](https://rubix982.github.io/open-concept-lab/demos/bending-spoons-check/index.html) | [bending-spoons-check](https://github.com/Rubix982/bending-spoons-check) |

## 1. The claim

- **Quote the claim word for word, with its date.** A paraphrase can't be checked against the original. The SubQ
  post was quoted from the text as pasted, and dated from "21h" before the paste. (12-06)
- **Split the post into separate claims, and say which ones can't be checked.** A plan for next year gets a "nothing
  to measure yet", not a verdict. (12-06)

- **Find where a claim's numbers came from, and check that.** The chart shared with "AI coding spend is down 90%"
  was the right half of an image in Bending Spoons' results release; the release's sentence, footnote and second
  chart said more than the claim did. (12-08)
- **Check the claim, not the person who repeated it,** when the figure circulates widely. The Bending Spoons page
  first checked one post sentence by sentence; the reader asked for the claim and the analysis instead. (12-08)

## 2. Free checks first

- **Check what costs nothing before anything that costs money:** list prices, the vendor's own charts, public model
  sizes, official announcements. Each check is one script writing one `results/*.json`. (12-06)
- **A vendor's charts can be read from the page itself.** SubQ's compute chart was an inline SVG, so its circles gave
  the exact values; its other charts were images, read off by eye and fingerprinted. (12-06)
- **Check the vendor's numbers against each other, not only against the world.** SubQ's own ratios implied a cost per
  token that varies 1.5× with length, where its post says the cost is "always the same". (12-06)
- **Read what the vendor's test harness hands its agent.** Autofit's Kaggle notes name the winning team's trick on 3
  of its 4 climbs; the post calls them "basic facts". The harness, not the headline chart, said what was tested. (12-07)
- **Find people in public data by every name they use.** Meta Kaggle has no account called "Philipp Singer"; the
  username `philippsinger` shows as "Psi". Tie the account to the person with an outside source, and say so. (12-07)
- **Read the chart's footnote, and the chart printed beside it.** Bending Spoons' footnote said the line was an
  estimate before week 30 and GPU costs after; the chart the post left out (pull requests per contributor) turned
  cost per pull request into cost per contributor. (12-08)
- **Check which starting point each number in a sentence uses.** "90% from the peak, while PRs went up 4x" paired
  week 32 with week 1; on one baseline the answer is −90% or 2.5×. My own 0.1 × 4 shortcut made the same mistake.
  (12-08)
- **When a cost changes how it is paid, list what each side counts.** Bending Spoons' chart went from an API price
  (the maker's chips, power, staff and margin) to "GPU costs"; the page first treated that as estimate against
  bill, and the reader saw the bigger gap: the people and infrastructure that run models in-house. A ledger of cost
  items, ticked per side, shows it. (12-08)
- **A chart printed as an image can be read marker by marker:** gridlines by colour, markers by colour or shape, the
  scale fitted to the gridlines, and an overlay to check by eye. On an index, week 1 reading 1.00 is the test.
  (12-08)
- **Where an official copy refuses scripts, use the company's own copy and say so.** sec.gov refuses clients that
  send no email address; the company's PDF is the same release. (12-08)
- **Find out how the vendor's baseline was made before comparing with it.** The chart's plain TabPFN-4 was an earlier
  submission made by code outside the repository, and it scored far above the plug-in's own baseline. (12-07)

## 3. A paid test

- **The money is the reader's decision, every time.** Agree a cap, run a pilot of a few requests, report its real
  cost, and only then run the rest. The script stops before any request whose worst case would pass the cap. (12-05,
  12-06)
- **API keys go in a file, never in the chat**, read by the script, with permissions 600, and deleted when the test is
  done. (12-06)
- **Build test documents from a seed, so each can be rebuilt exactly.** The right answers are then known, the
  documents needn't be stored, and anyone can resend the exact request. (12-06)
- **Plant more than one kind of question.** Finding one line, following a chain, counting, and saying "not found"
  failed in different ways: SubQ Savant found lines every time and counted 5.5 to 28 times too high. (12-06)
- **Streaming may not stream.** SubQ's streamed answers arrived in one burst at the end, so the first streamed token
  measured nothing. Requests with a 16-token allowance measured reading time instead. (12-06)
- **Requests that fail are a result, and worth a second look.** 7 of 25 used up their output allowance thinking;
  sending those 7 again with four times the room turned 3 into answers. (12-06)
- **Keep raw model output, not only the scores.** The Prudential explorer needed the held-out predictions, which the
  first run threw away; repeating that fit cost 21,970 credits and gave the same cut points to the last digit. (12-07)
- **A free tier is still the reader's account.** Quote every call first and keep a cap, even when no money moves.
  (12-07)
- **If a paid run can't happen, say so on the page and stop raising it.** The Qwen4 run needed credits that weren't
  there; the page says "not run". (12-05)

## 4. The look

- **Every page gets its own look, chosen from previews.** A look carried over from the day before read as "the same
  page again". (12-04)
- **Work the look out from a real process.** Baggage X-ray, split-flap board, oscilloscope: each look's rules come from
  how the real thing works, and the oscilloscope's "a trace always shows its scale" became a settings line on every
  chart. (12-04, 12-06)
- **Offer previews as one sample page, described in plain words, with nothing unlabelled on it.** A decorative grid
  with no label, and a vague description of the preview page, both confused the reader. (12-06)
- **Write a new stylesheet; never copy the last one.** Copying brought three name clashes (`.bar`, `.sg`, an
  `id="scan"`), each invisible until a screenshot. (12-03, 12-04)
- **Dark, relaxing grounds, wide pages, even type weights.** An ultra-heavy display face next to a light body read as
  "too thick then too light". (12-03)
- **Start big and roomy:** a 19px body with a 1.7 line height, about 21px for leads and verdicts, 14px chart labels,
  about 70px between blocks. The reader asked twice for more room before this stuck. (12-03, 12-06)
- **Validate chart colours with a script**, for colour-blind readers and contrast, not by eye. (12-06)

## 5. The page

- **For an interpretability writeup, use the interp-writeup skill** (patternbook
  `skill/interp-writeup/`, learned from a survey of Goodfire's research posts) for its rules on
  numbers: the denominator and comparison beside each number, and n and the interval method in each
  caption. Its first version lost a blind test (C-062) to a draft that followed this section: the
  reader wanted headings, findings at once and the figure right under its heading, not "a wall of
  text". The skill was revised to put structure before prose. (12-29)
- **For data and machine-learning claims, show, don't tell.** The reader steps, clicks, drags or slides on the real
  data, and the prose shrinks to captions. Autofit's first draft met every 12-06 rule and was still "too much text and
  not interactive". What replaced it: a stepper moving pieces along the leaderboards, a table whose rows open the
  source text, boundaries the reader drags with a live score, a slider for a trade-off. (12-07)
- **Open with the story: what each named thing is.** A reader may not know the product or the competition. Show the
  product's own screenshot (a licence permitting) with a guided tour, the evidence as the vendor published it, and
  the competition's own record. (12-07)
- **Say in the header why it happened, not only what was measured.** The Bending Spoons header showed the fall and
  its baselines but not the cause the release gives (closed models bought per token, then open-weight models on
  its own GPUs); the reader asked for it up front. A before-and-after diagram that lights up its weeks on the chart
  fixed it. (12-08)
- **Where a number depends on a choice, give the reader the choice:** the baseline week, the last week, how far an
  estimate is off. (12-08)
- **Define terms in a tap, not a paragraph**, once the page is interactive: a dotted term opens its definition. (12-07)
- **Render source text the way it was written.** A Markdown note shown raw, asterisks and all, read as a fault. (12-07)
- **Diagram first: one figure per claim**, and where the reader might dispute a setting, a control that changes it.
  (12-06)
- **Every number on the page is computed from the results**, headlines and verdict sentences included. It caught "6×"
  where the ratio was 5.5×. (12-06)
- **One finding at a time.** A numbered list of findings at the top, one per line; then each finding with its own
  heading and figure. A paragraph carrying four findings at once wasn't clear enough, even with every rule met. (12-06)
- **Define every term where it first appears.** Run the research-legibility census before publishing: the SubQ page
  first had about 30 terms used before they were explained. (12-06)
- **Show one real example from the data:** a few lines of a real test log, the questions, the right answers, and what
  the model said. (12-06)
- **Keep the reversals.** A short "how the test changed as it ran" section says what was planned, what didn't work,
  and what was done instead. (12-06)
- **Match the density of an infographic element by element**, if the reader points at one: every tile its own small
  chart from real data, process cards with their settings, charts with axes and keys. (12-05)
- **Check limits against the data, like claims.** "The reasoning can be read in the run files" was written before it
  was checked, and it was false. (12-06)

## 6. Before publishing

- **Render it and look**, at desktop width and at 390px. Check every element wider than the screen, not just the
  first few: two unwrappable labels made the phone page 722px wide. (12-06)
- **Check every quote word for word against its source**, including quotes a research agent brought back. (12-06)
- **Check quotes with a script as well as by eye.** It found a paraphrase inside quote marks; text printed inside
  a chart image has no text layer and still has to be checked by eye. (12-08)
- **Run the legibility census by hand on HTML.** The census script looks for Markdown marks, so on rendered page
  text it found nothing; the hand count found 15 terms used before they were explained. (12-08)
- **Check every date against the chart's span.** "Bought Airtable and Miro during these weeks" was wrong: Miro
  closed in week 44, after the chart ends. (12-08)
- **Publish a private copy first, and ask before anything goes public.** Repo, site and patternbook are each a public
  push, and each waits for a yes. (every writeup)

## 7. Publishing

- **The code goes in a public repo:** scripts, results, a README with one command per check, an MIT licence. (12-05,
  12-06)
- **Leave out what isn't ours to publish:** a vendor's own pages and images (keep their fingerprints and a script that
  downloads them again) and opaque outputs such as encoded reasoning. (12-06)
- **The page goes on Open Concept Lab:** its folder, a `web/data/built.yml` entry with a 1200×750 card image, and the
  folder added to `.github/workflows/web.yml`. Stage only the writeup's own files. (12-04 to 12-06)
- **Push the repo before a draft links to it.** The page's top bar linked a repository that didn't exist yet, and
  the reader noticed first. (12-07)
- **Show a vendor's image only where its licence lets you.** Autofit's screenshot is Apache 2.0, so it ships, with
  credit. Prior Labs' chart is theirs: the private draft shows it, and public copies fall back to a link. (12-07)
- **Lessons about the look go into the patternbook's field notes** (`github.com/Rubix982/patternbook`, `docs/field-notes.md`).
  (12-03 onward)

## 8. After

- **When the writeup checks a company's claims, give them a report:** what was sent, what came back, request times,
  a script that rebuilds any request, and questions written as requests. Say plainly that they didn't review it.
  (12-06)
- **The LinkedIn post opens with the main finding**, keeps to numbers, runs to about 2,300 to 2,500 characters, ends
  with the links, and carries a near-square image of the findings. (12-05, 12-06)
