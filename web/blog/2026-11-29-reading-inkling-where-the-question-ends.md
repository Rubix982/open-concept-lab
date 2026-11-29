---
title: "Reading Inkling 2 Mini where the question ends"
slug: reading-inkling-where-the-question-ends
authors: [saif]
tags: [lab-notes, method]
date: 2026-11-29
standfirst: >
  Notes from one day in NDIF's Looped Lens Challenge, read against Goodfire's
  "Interpreting Inkling 2 Mini" (Andrew Lee et al., 20 November 2026): where a
  lens reads mattered more than which lens.
status: draft
draft: true
---

Where a lens reads mattered more than which lens. On 58 single-answer questions, moving the read from the chat template's last token to the question mark raised our held-out pass rate from **0.50 to 0.79** with the plain logit lens, and no lens we tried at the last token did better than 0.67. With the plain lens, day and month answers that are readable at the question mark are no longer readable seven tokens later, at the template's last token. Arithmetic is the exception: the sum is readable almost only in the model's last six layers, and about three times as often when the answer is the next word as when the model is still reading the question.

Goodfire's post describes Inkling 2 Mini's architecture and compares lenses on web text. Three of our results build on it directly. Two fall in parts of the model it did not study, chat-template positions and computation, and one of its findings turned out not to matter for reading answers.

<!-- truncate -->

## What the challenge measures

Inkling 2 Mini stores 24 layers and runs layers 6–17 three times, so a token passes through 48 *layer visits*, numbered 0–47 in the order they run. Visits 42–47 are the last six layers, which we call the final block (Goodfire's block 4). A lens turns the state entering one visit into a ranked list of tokens. The challenge reads up to 10 visits per question, all at one token position, and keeps the top 10 tokens at each. A judge model sees those lists and five options: the hidden answer the model computes but never writes, and four wrong ones. Each visit votes for the highest-ranked option it names, and the question passes if the answer gets strictly more votes than every other option.

We measured on 58 questions: 48 we wrote (facts, small computations, multi-step questions, other languages, typos, in chat and raw form) and the challenge's 10 practice questions. We scored with the voting rule and string matching plus a few aliases, which is stricter than the real judge. *Held-out* below means we chose the 10 visits on one random half of the questions and scored on the other half, averaged over six splits.

For the trained lens we reimplemented the output head locally, downloading only the unembedding and final norm from the 19.5 GB checkpoint by byte range. The local copy agreed with NDIF on 91.5% of top-10 tokens and 98.5% of per-visit votes, and an end-to-end NDIF run failed on exactly the six dev questions the local copy predicted.

## The starter lens reads one block's partial sum

Goodfire report that Inkling 2 Mini has no single residual stream. Each block of six layers keeps its own running sum, and each layer reads a learned mix of the completed block sums. In the transformers implementation, the tensor a layer receives as `hidden_states` is the running sum of its own block so far. The challenge's starter lens reads that tensor, so in the middle of a block it sees part of one block's work.

Two consequences show in the readouts. Readability peaks at block ends. At the last token, visit 36, right after the first looped block finishes on the third pass, names the answer for 22 of 58 questions, and visit 37 for none. Visit 24, the same point on the second pass, reads 7, against 1 and 0 at visits 23 and 25. That matches Goodfire's observation that the logit lens works only at the final layers of each loop.

The second consequence is less obvious. Every pass restarts from the prelude's output, so the first layer of each pass receives the same tensor, and visits 6, 18 and 30 return identical top-30 readouts on all 58 questions. The second looped block's output on the first two passes is never any layer's `hidden_states`; it reaches the next pass only through the cross-loop message.

We tried reading what the layer actually computes on instead: the output of its own depth-mixing module. It reads more mid-block visits — at visit 42, 17 correct votes against 4 — but the held-out pass rate for the best 10 visits fell from 0.506 to 0.425. Mid-block visits became readable without carrying anything the late visits lacked. A third lens, which applies the model's own final mixer to each visit's block sums, scored 0.517. None beat the starter's own choice of visits, at 0.557.

## Reading at the question mark mattered more than any lens

Our chat prompts end with `<|message_model|>`, the token that opens the model's turn, and the challenge recommends reading there. At the final visit the logit lens there predicts `<|content_thinking|>`: the model is about to open a thinking block. We read all 48 visits at three other positions, each chosen by a fixed rule from punctuation or the template, which the challenge's rules allow (they give "the last question mark" as an example). The question mark won by a wide margin: held-out **0.787**, against 0.500 at the last token, 0.431 at `<|end_message|>` and 0.236 at the last ".".

The gain is concentrated where the starter failed. "What is the day after Monday?" read at its "?" gives " Tuesday" at visits 44, 46 and 47, alongside "вторник" and "Dienstag". At the template's last token, seven tokens later, the same visits read " week" and " days". Days went from 0/3 to 3/3, months from 0/2 to 2/2, and the practice set from 6/10 to 9/10.

Goodfire's post does not discuss read positions inside a chat template, and their lens comparison used web text, where the last token is where the next word is decided. In the chat prompts we tested, the recommended read position sits seven tokens past the point where most answers are readable.

## The coda lens helps at the last token and adds nothing at the question mark

Goodfire report that the coda lens, which runs the model's last block on an intermediate state, "works very well". They released no code, so we wrote one. It takes the state at a visit (the partial sum and the completed block sums, at every position), runs layers 18–23 on it with the masks the model used, then applies the final mixer, norm and unembedding. At the last token it lifts the held-out pass rate from 0.557 to **0.672**, and it reads answers from the second pass onward. From visit 20, most visits give 22 to 36 correct votes; before the final block, the starter lens reaches that range only at visit 36. At the question mark it ties the plain lens at 0.787, with a wider average winning margin, 5.97 votes against 3.69.

We kept the plain lens for our entry. The coda lens uses the completed sums of earlier blocks, because the model's own last block reads them, and we have not yet confirmed with the organisers that this counts as reading one visit.

## A trained lens that ranked answers higher lost more votes

We trained a low-rank correction per visit to put probability on the answer token: rank 32, starting at zero so that it begins as the logit lens, on 909 synthetic questions read at the question mark, with each question type weighted equally. The correction is linear, so it can redirect what the state holds but cannot do arithmetic itself. On a held-out fifth of those questions it looked like a clear win. At visit 46 the answer was in the top 10 for 154 of 182 questions, against 104 untrained. For arithmetic it was 58 of 83, against 22 untrained and 24 for a lens that always lists the ten commonest answers.

Then we scored the same held-out questions the way the judge does, with five options whose four wrong ones were close: nearby numbers, neighbouring days, other letters. Trained at all ten visits, the lens scored **0.516, below the untrained 0.571**. At the early and middle visits it spreads probability over answers of the right type. Letters went from 6/6 to 0/6, days from 7/8 to 3/8, antonyms from 14/14 to 6/14. Restricted to visits 43–47, with the untrained lens at the other five, the same weights scored **0.698**, and arithmetic rose from 27 to 41 of 83. On our 58 questions, which the lens never saw, that split passes 51 against 48 untrained.

So at this point the position result stands, the trained lens helps only in the final block, and top-10 inclusion was the wrong guide to where it helps.

Goodfire scored lenses by whether the top 50 contains the model's own output token and by the probability mass on those 50. That is the right test of whether a lens tracks what the model will say next on web text. It cannot catch a lens that spreads probability over plausible wrong answers, because a metric that checks only whether the right token is present gives no penalty for ranking them next to it. The challenge's voting rule does.

## Arithmetic answers appear only in the final block, and mostly when the answer is the next word

"What is 9 − 2?" is the one practice question we never pass. On it, the trained lens lists small numbers — 5, 4, 3, 2, 6 — rather than 7. It has learned the answer's rough size.

To see where the sum gets done, we took the 417 arithmetic questions in our training set and asked how often the untrained lens has the answer in its top 10:

| Prompt form | visits 24 and 36, inside the loops | visits 45–46, final block |
|---|---|---|
| raw `9 - 2 =`, where the next word is the answer | 1–2% | 71–75% |
| chat, read at the "?" | 3–6% | 24–35% |

At the chat template's last token, none of our six dev arithmetic questions had the answer in any visit's top 10, under any of the four lenses we tried there (plain, mixed-input, final-mixer, coda).

Inside the loops the answer is almost never readable, in either form, even when it is the next word. The final block finishes the sum about three times as often when the answer is the next word as when the model is still reading the user's message. Our working hypothesis is that the model completes the sum mainly when it is about to write it. In chat format, the positions a single-position lens may read would then hold the type of task ("subtraction") and the answer's rough size, and the exact number about a quarter to a third of the time.

Neither earlier post covers this. Thinking Machines report that more loop passes help multi-step reasoning and leave recall unchanged; Goodfire do not study computation. Under our lenses the arithmetic result is readable inside the loops for at most 6% of questions.

## The dominant coordinate does not hide the answers

Goodfire found one coordinate, 2027 of 2304, carrying about 46% of the squared norm on web text and flipping sign at the end of the last loop. At the question mark it carries 24–33% of the squared norm at visits 22–40 and drops out of the top three by visits 43–46. Our lenses divide by the state's RMS before the output head. We expected the outlier to swamp everything else at the loop visits, since the early readouts are the same punctuation (",", " and", " и") for every question. Zeroing it moved the dev pass rate from 48 to 48 of 58, and zeroing the top three coordinates moved it to 49.

The expectation was wrong for a reason we should have seen first. Dividing every coordinate by a larger RMS scales every logit by the same factor, which cannot reorder a top-10. Zeroing coordinate 2027 changes the ranking only through its own column of the unembedding, and that column contributes little. The identical punctuation at early visits has some other cause.

## Limits

**What these results do not show.**
- All 58 test questions and all 909 training questions are ours, written close to the challenge's practice questions. The hidden datasets will word things differently.
- Our scorer is stricter than the real judge, so absolute pass rates run low. The comparisons between lenses and positions are what we report.
- "Not readable" means not readable by the lenses we tried. It bounds what the model holds from below.
- One model, one chat format (thinking effort 0), one training run of the lens with one seed.

**What was not done.**
- The direct test of the arithmetic hypothesis: chat prompts with the model's reply already started ("…The answer is"), read at the last token. One NDIF run, about ten minutes. If it reads near the raw-prompt rate (about 70%), the hypothesis stands; if it stays near 30%, format is not the cause.
- A trained lens on the mixed-input states, or at positions other than the question mark: about 25 minutes of state collection on NDIF and 40 of training per variant.
- Leaderboard scores. Our entry is not yet submitted. On 29 November the top entry on the leaderboard passed every question on three of the four scored datasets (1.000 each, 0.94 on the fourth), so either those datasets hold few chat-format arithmetic questions read at a question mark, or some lens reads what ours does not.
- Confirming with the organisers that the coda lens's use of earlier block sums counts as reading one visit: one question on the challenge's Discord.

**How the results may not be used.**
- The question-mark rule is a read position for this benchmark's prompts. It is not evidence that the model keeps answers at question marks in general, and on prompts where the model's reply has already started our entry reads at the last token instead.
- The arithmetic percentages describe readability under particular lenses. They are not a ceiling on what any lens could read.

## Artifacts

- Lens weights: [huggingface.co/Rubixx982/looped-lens-weights](https://huggingface.co/Rubixx982/looped-lens-weights) (rank 32, read at the question mark).
- Code, question sets and run logs: released with our challenge submission, under MIT.

The close-option test is the one we nearly skipped. The trained lens we had already wired into our entry, active at every visit, passed 50 of our 58 questions, and it would have gone out that way. On the close-option test it scored 0.516, below the lens it was meant to improve.
