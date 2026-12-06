---
title: "Reading Inkling 2 Mini where the question ends"
slug: reading-inkling-where-the-question-ends
authors: [saif]
tags: [lab-notes, method]
date: 2026-11-29
standfirst: >
  Notes from three days in NDIF's Looped Lens Challenge, read against Goodfire's
  "Interpreting Inkling 2 Mini" (Andrew Lee et al., 20 November 2026): where a
  lens reads mattered more than which lens.
status: draft
draft: true
---

Where a lens reads mattered more than which lens. On 58 single-answer questions, moving the read from the chat template's last token to the question mark raised our held-out pass rate from **0.50 to 0.79** with the plain logit lens, and no lens we tried at the last token did better than 0.67. The rule held on questions we did not write: of 66 questions from PopQA, a published question set, that the model can answer, our challenge entry passed 65 reading at the question mark and 58 reading at the last token. With the plain lens, day and month answers that are readable at the question mark are no longer readable seven tokens later, at the template's last token. Arithmetic is the exception. The sum is readable only in the model's last six layers, for all 120 of the sums we tested once the model's reply has started, and at the question mark only for some sums written in words.

<!-- truncate -->

Goodfire's post describes Inkling 2 Mini's architecture and compares lenses on web text. Three of our results build on it directly. Three fall in parts of the model it did not study: chat-template positions, computation, and facts the model uses without writing them. One of its findings turned out not to matter for reading answers. In the order of the sections below:

1. The challenge's starter lens reads one block's running sum, so answers are readable only at block ends (confirms Goodfire).
2. Reading at the question mark instead of the chat template's last token raised the held-out pass rate from 0.50 to 0.79, and the gain held on PopQA's wording (outside Goodfire's scope). With the read fixed at the last token, our entry's lens passed 127 of 233 questions against the starter's 123, so nearly all of its gain came from where it read.
3. Goodfire's coda lens lifts the last token from 0.557 to 0.672 and adds nothing at the question mark.
4. A trained lens that put the answer in its top 10 far more often lost votes once wrong options were close (0.516 against 0.571), which Goodfire's inclusion metric cannot detect; confined to the last five visits it scored 0.698.
5. A sum's answer is readable for 120 of 120 sums once the reply has started; at the question mark, almost only when the sum is written in words (outside Goodfire's scope).
6. In two-hop prompts, the plain lens reads the unwritten middle entity in the last six layers whenever the model knows the first fact (73 of 79) and almost never otherwise (6 of 165), and a bare mention of the first entity does not make it readable (2 of 79). Inside the loops the plain lens misses it, but Goodfire's coda lens reads it, 53 of 79 times on the third pass (outside Goodfire's scope).
7. Goodfire's dominant coordinate does not hide answers from a lens (48 of 58 passed with it and without it).

## What the challenge measures

The model runs on NDIF, the National Deep Inference Fabric, which lets code read a model's internal states remotely; every lens in this note read the model there. Inkling 2 Mini stores 24 layers in four blocks of six. The first block (layers 0–5, the *prelude*) and the last (layers 18–23, the *final block*, Goodfire's block 4) run once. The two middle blocks (layers 6–17, the loop) run three times in a row, in three *passes*. So a token passes through 48 *layer visits*, numbered 0–47 in the order they run: 0–5 the prelude, 6–17, 18–29 and 30–41 the three passes, 42–47 the final block.

A lens turns the state entering one visit into a ranked list of tokens. The simplest is the logit lens, which applies the model's own final norm and unembedding to that state. The challenge ships a *starter* entry that uses it at ten fixed visits, reading at the prompt's last token. An entry reads up to 10 visits per question, all at one token position, and keeps the top 10 tokens at each. A judge model sees those lists and five options: the *intermediate* and four wrong ones. In most questions the intermediate is the answer, read before the model starts to write it. In some it is a fact the model works out on the way to its answer and never writes. Each visit votes for the highest-ranked option it names, and the question passes if the intermediate gets strictly more votes than every other option.

Our entry, the configuration we would have submitted, reads at the question mark when the prompt ends by opening the model's turn (the rule below) and at the last token otherwise. It uses the logit lens at visits 22, 23, 24, 35 and 36 and a trained lens at visits 43–47, both described below.

We measured on 58 questions: 48 we wrote (facts, small computations, multi-step questions, other languages, typos; in the chat template and as raw text without it) and the challenge's 10 practice questions. We scored with the voting rule and string matching plus a few aliases, which is stricter than the real judge. *Held-out* below means we chose the 10 visits on one random half of the questions and scored on the other half, averaged over six splits. Later we checked the entry on two published question sets that we filtered and sampled but did not word: 402 raw-text prompts from TwoHopFact (Yang et al. 2024) and 185 chat questions from PopQA (Mallen et al. 2023).

To train a lens (described below) we reimplemented the output head locally, downloading only the unembedding and final norm from the 19.5 GB checkpoint by byte range. The local copy agreed with NDIF on 91.5% of top-10 tokens and 98.5% of per-visit votes, and an end-to-end NDIF run failed on exactly the six of our 48 questions that the local copy predicted would fail.

## The starter lens reads one block's partial sum

Goodfire report that Inkling 2 Mini has no single residual stream. Each block of six layers keeps its own running sum, and each layer reads a learned mix of the completed block sums. In the transformers implementation, the tensor a layer receives as `hidden_states` is the running sum of its own block so far. The challenge's starter lens reads that tensor, so in the middle of a block it sees part of one block's work.

Two consequences show in the readouts. Readability peaks at block ends. At the last token, visit 36, right after the first looped block finishes on the third pass, names the answer for 22 of 58 questions, and visit 37 for none. Visit 24, the same point on the second pass, reads 7, against 1 and 0 at visits 23 and 25. That matches Goodfire's observation that the logit lens works only at the final layers of each loop.

The second consequence is less obvious. Every pass restarts from the prelude's output, so the first layer of each pass receives the same tensor, and visits 6, 18 and 30 return identical top-30 readouts on all 58 questions. The second looped block's output on the first two passes is never any layer's `hidden_states`; it reaches the next pass only through the cross-loop message, a separate input the model hands from one pass to the next.

We tried reading what the layer actually computes on instead: the learned mix of block sums that the layer takes as input (the *mixed-input lens*). It reads more mid-block visits — at visit 42, 17 correct votes against 4 — but the held-out pass rate for the best 10 visits fell from 0.506 to 0.425. Mid-block visits became readable without carrying anything the late visits lacked. A third lens (the *final-mixer lens*) applies the model's own last mix of block sums, the one its output head reads, to each visit's block sums, and scored 0.517. None beat the starter's own choice of visits, at 0.557.

## Reading at the question mark mattered more than any lens

Our chat prompts end with `<|message_model|>`, the token that opens the model's turn, and the challenge recommends reading there. At the final visit the logit lens there predicts `<|content_thinking|>`: the model is about to open a thinking block. We read all 48 visits at three other positions, each chosen by a fixed rule from punctuation or the template, which the challenge's rules allow (they give "the last question mark" as an example). The question mark won by a wide margin: held-out **0.787**, against 0.500 at the last token, 0.431 at `<|end_message|>` and 0.236 at the last ".".

The gain is concentrated where the starter failed. "What is the day after Monday?" read at its "?" gives " Tuesday" at visits 44, 46 and 47, alongside "вторник" and "Dienstag". At the template's last token, seven tokens later, the same visits read " week" and " days". Days went from 0/3 to 3/3, months from 0/2 to 2/2, and the practice set from 6/10 to 9/10.

All of that was measured on questions we wrote and chose the rule on. So we took 185 questions in PopQA's own wording ("What is the capital of South Carolina?", "In what country is Shintotsukawa?", "What genre is Mandrill?"), wrapped as the practice questions are, and ran three entries end to end on NDIF. On the 66 whose answer the model gives as the first token of its reply, our entry passed 65. The same entry reading at the last token passed 58, and the challenge's starter 55. Reading at the question mark gained 8 of those 66 questions and lost 1, most of them capitals. On the questions the model cannot answer, it moved about as many guesses one way as the other (22 gained, 15 lost). The first reply token undercounts what the model knows (it often opens with "The"); counting its top three tokens instead, 83 questions, the three entries pass 81, 73 and 69. Our entry's other changes, its visits and the trained lens, changed 9 questions on this set, 5 for and 4 against. These are single runs, and NDIF does not return identical results twice: two runs of the unchanged entry agree on the exact top 10 of only 4 of 100 practice readouts, as near-tied tokens swap places. Pass or fail barely moves, though. Run twice on this set, the entry passed 112 and 110, with no change among the 66 known questions.

Goodfire's post does not discuss read positions inside a chat template, and their lens comparison used web text, where the last token is where the next word is decided. In the chat prompts we tested, the recommended read position sits seven tokens past the point where most answers are readable.

Phase 1 closed on 4 December. The organisers' code for the next phase, on an unreleased branch of the challenge repository, calls a lens with nothing but the state at the question's last token, after wiping the prompt, so an entry can no longer choose the question mark. We ran our entry's lens under that constraint: the same visits and the same trained lens, given only the last token's state. It passed 29 of our 48 dev questions against the starter's 27, 98 of the 185 PopQA questions against 96, and 6 of the 10 practice questions, the same as the starter. Reading at the question mark, the same lens had passed 41, 112 and 9. (Their runner does not run on NDIF yet, because it calls the model's modules after the forward passes, which NDIF currently refuses. We called the lens inside each forward pass instead, with the same inputs. The starter scored 6 of 10 on practice that way, as it does in Phase 1.) Our trained lens was fitted at the question mark, so this is a lens used away from where it was trained.

So we refit the same lens on last-token states, at every visit from 20 to 47, and chose the ten visits to read on 182 training questions held out from the fit. The choice used the refit lens at one visit, 46, and the plain lens at the other nine (22, 33 to 36, 43 to 45, and 47). On NDIF it passed 33 of the 48 dev questions, 8 of the 10 practice questions and 97 of the 185 PopQA questions, against the starter's 27, 6 and 96. Almost all of the dev and practice gain comes from the one refit visit. Scored on our own copy of the model's head, which gave the same totals, swapping the plain read at visit 46 for the refit one gains 7 of our 58 questions and loses none. Six of the seven are small computations (days of the week, months, a sum), where the plain lens at visit 46 names the topic (" week", " calendar") and the refit lens names the answer; the seventh asks for a language. Moving the read from the question mark to the last token had cost 15 questions on dev and practice (50 to 35) and 14 on PopQA (112 to 98). The refit lens wins back 6 of the first 15 and none of the 14.

## The coda lens helps at the last token and adds nothing at the question mark

Goodfire report that the coda lens, which runs the model's last block on an intermediate state, "works very well". They released no code, so we wrote one. It takes the state at a visit (the partial sum and the completed block sums, at every position), runs layers 18–23 on it with the masks the model used, then applies the final mixer, norm and unembedding. At the last token it lifts the held-out pass rate from 0.557 to **0.672**, and it reads answers from the second pass onward. From visit 20, most visits give 22 to 36 correct votes; before the final block, the starter lens reaches that range only at visit 36. At the question mark it ties the plain lens at 0.787, with a wider average winning margin (votes for the intermediate minus votes for the strongest wrong option), 5.97 against 3.69.

We kept the plain lens for our entry, because the coda lens uses the completed sums of earlier blocks (the model's own last block reads them) and we were not sure this counts as reading one visit. It does. The challenge's rule clarifications of November 24 say a lens "may run the model's own later layers on that state, as a coda lens does; the model's own attention then sees the other positions, which is fine." We found that sentence only after Phase 1 had closed. We also tried it in place of our entry's five plain-lens loop visits (14, 28, 36, 40 and 41, chosen on our own 58 questions). On the published sets it changed nothing: PopQA 111 against 112 of 185, TwoHopFact 141 against 141 of 402, within the run-to-run noise. On "9 − 2" it did list 7 at the question mark, where the plain lens reads 1 of 120 such sums. The six layers it runs can attend back to the 9 and the 2 and subtract on their own, and the rules allow that.

## A trained lens that ranked answers higher lost more votes

We trained a low-rank correction per visit to put probability on the answer token, a tuned lens (Belrose et al. 2023) restricted to rank 32 and trained on answers rather than on the model's next token. It starts at zero, so that it begins as the logit lens ("untrained" below), on 909 synthetic questions read at the question mark, with each question type weighted equally. The correction is linear, so it can redirect what the state holds but cannot do arithmetic itself. On a held-out fifth of those questions it looked like a clear win. At visit 46 the answer was in the top 10 for 154 of 182 questions, against 104 untrained. For arithmetic it was 58 of 83, against 22 untrained and 24 for a lens that always lists the ten commonest answers.

Then we scored the same held-out questions the way the judge does, with five options whose four wrong ones were close: nearby numbers, neighbouring days, other letters. Trained at all ten visits, the lens scored **0.516, below the untrained 0.571**. At the early and middle visits it spreads probability over answers of the right type. Letters went from 6/6 to 0/6, days from 7/8 to 3/8, antonyms from 14/14 to 6/14. Restricted to visits 43–47, with the untrained lens at the other five, the same weights scored **0.698**, and arithmetic rose from 27 to 41 of 83. On our 58 questions, which the lens never saw, that split passes 51 against 48 untrained.

So at this point the position result stands, the trained lens helps only in the final block, and top-10 inclusion was the wrong guide to where it helps.

Goodfire scored lenses by whether the top 50 contains the model's own output token and by the probability mass on those 50. That is the right test of whether a lens tracks what the model will say next on web text. It cannot catch a lens that spreads probability over plausible wrong answers, because a metric that checks only whether the right token is present gives no penalty for ranking them next to it. The challenge's voting rule does.

## Arithmetic answers appear in the final block once the reply has started

"What is 9 − 2?" is the one practice question we never pass. On it, the trained lens lists small numbers — 5, 4, 3, 2, 6 — rather than 7. It has learned the answer's rough size.

To see where the sum gets done, we first took the 417 arithmetic questions in our training set and asked how often the untrained lens has the answer in its top 10:

| Prompt form | visits 24 and 36, inside the loops | visits 45–46, final block |
|---|---|---|
| raw `9 - 2 =`, where the next word is the answer | 1–2% | 71–75% |
| chat, read at the "?" | 3–6% | 24–35% |

At the chat template's last token, none of the six arithmetic questions among our 58 had the answer in any visit's top 10, under any of the four lenses we tried there (plain, mixed-input, final-mixer, coda).

That suggested the final block finishes the sum mainly when the model is about to write it. But the two rows are different questions, and the training set mixes phrasings ("9 - 2", "9 minus 2", "subtract 2 from 9"), small answers, and answers that repeat an operand. So we wrote 120 new sums, 40 each of addition, subtraction and multiplication, with no answer equal to an operand and none taken from the training set. We read each at several positions of two prompts: the raw `34 + 32 = `, and the chat prompt with the model's reply already started, `…<|message_model|><|content_text|>The answer is `. The model attends only to earlier tokens, so that chat prompt's question mark and `<|message_model|>` hold the same states as the challenge's prompt, which ends at `<|message_model|>`. Then we repeated the chat prompts with the sums in words ("34 plus 32").

| Read at | answer is the next token | sums with symbols | sums in words |
|---|---|---|---|
| raw, after `= ` | yes | 120/120 | — |
| chat, at `<\|content_text\|>` | yes | 120/120 | 120/120 |
| chat, after `The answer is ` | yes | 120/120 | 120/120 |
| chat, at the "?" | no | 1/120 | 38/120 |
| chat, at `<\|message_model\|>` | no | 9/120 | 8/120 |

*Untrained lens, answer in the top 10, best of visits 44–47. Wherever the answer is the next token, the model's own prediction is right for all 120 sums.*

Once the reply has started, the answer is in the top 10 for every sum by visit 45. Inside the loops it is almost never there: at visits 24 and 36, at most 1 of 120 in any position, even when the answer is the next token. Before the reply starts, phrasing decides. With symbols, the sum is absent at the question mark. With words, 38 of 120 read there, and most of them are products: at visit 46, 25 of 40 for "times", 8 of 40 for "plus", none of 40 for "minus". The training set shows the same split, and it is what the 24–35% in the first table was averaging over: sums written with symbols read 4–7 of 88 at the question mark, and "times" or "multiplied by" 43–49 of 53.

So the model does the sum in its final block when it is about to write it, and before that only for some products and sums written in words. The challenge's chat prompts end at `<|message_model|>`, where 8–9 of 120 read in either phrasing. "What is 9 − 2?" is subtraction with symbols, the case where least reads: at visit 46, 0 of 40 subtractions at the question mark and 1 of 40 at `<|message_model|>`. The trained lens puts the answer somewhere in its top 10 for 32–46 of the 120 symbol sums at the question mark, but lists it as the first number for only 4–10, which is what a lens that has learned plausible numbers rather than the sum would do.

Neither earlier post covers this. Thinking Machines report that more loop passes help multi-step reasoning and leave recall unchanged; Goodfire do not study computation. Under the untrained lens an arithmetic answer is readable inside the loops for at most 1 of 120 sums, wherever we read.

## A fact the model uses without writing it is readable when the model knows it

The challenge says some scored questions hide an intermediate that the model works out and never writes. TwoHopFact is built from such compositions. "The national anthem of the country with Abuja as its capital is named" needs Nigeria, the *bridge entity* between the two facts, and never says it. We took 244 of its two-hop prompts whose bridge entity is one token, and 158 one-hop prompts that stop where the bridge would be written ("The country with Abuja as its capital is"). Each was scored on the bridge against four others of its type, read at the last token.

The bridge passed on about a third of either kind (entry 62 of 158 one-hop, 79 of 244 two-hop; the starter within 2), and the score followed the type of entity: country bridges passed almost always, singers and game developers almost never. To separate what the model knows from what the lens reads, we had the model complete each one-hop sentence in its own turn and counted it as knowing the bridge when its first token named it, which it did for 59 of 158. Where it knew, the bridge passed on 54 of 59 one-hop prompts and 73 of 79 two-hop prompts. Where it did not, it passed on 8 of 99 and 6 of 165. So a bridge the model never writes is read about as often as one it is about to write, and what limits the score here is what the model knows. On the obscure songs it guesses " Eric", " Jim", " Bey".

Under the plain lens the bridge is read in the final block. Across the 244 two-hop prompts, visits 22–24 and 35 vote for it 0–2 times and visit 36 22 times, then visits 43–45 71–73 times, falling to 37 by visit 47. The answer's own first word is in the top 10 for 79–87 of the 244 at visits 43–45 and 70 at visit 47, so the answer does not simply take the bridge's place. 
That is the plain lens, which Goodfire found reads poorly inside the loops, so its silence there says little. We ran the coda lens at all 48 visits on the 79 two-hop questions whose bridge the model knows. It reads the bridge inside the loops. From states that have only been through the prelude (visits 0–6) it gives at most 15 of 79 votes. At the end of the loop's first block it gives 36 on pass 1 (visit 12), 37 on pass 2 (visit 24) and 53 on pass 3 (visit 36), where the plain lens gives 0, 1 and 17. On the bare-mention prompts the coda lens reads the bridge at most 3 times at any visit. But the coda lens runs the model's last six layers on each state, and those layers attend over every earlier position, so they can produce the bridge themselves. What this shows is that the loop's states increasingly hold what the final block needs to produce the bridge, most of all on the third pass. It does not show that the loop writes the bridge down. Thinking Machines report that loop passes help multi-step reasoning; this is consistent with that and does not test it.

The first entity often co-occurs with the bridge (Abuja with Nigeria), so we checked whether naming it is enough. For each two-hop question we wrote a control prompt that names only the first entity, "I wrote the word Abuja on the board, and then", with the same options. Where the model knows the bridge, the control passed on 2 of 79, against 73 of 79 for the two-hop sentence; it passed on none in all but one composition. A mention does not put the bridge in the final block's readouts; the sentence that needs it does.

## The dominant coordinate does not hide the answers

Goodfire found one coordinate, 2027 of 2304, carrying about 46% of the squared norm on web text and flipping sign at the end of the last loop. At the question mark it carries 24–33% of the squared norm at visits 22–40 and drops out of the top three by visits 43–46. Our lenses divide by the state's RMS before the output head. We expected the outlier to swamp everything else at the loop visits, since the early readouts are the same punctuation (",", " and", " и") for every question. Zeroing it moved the pass rate on our 58 questions from 48 to 48, and zeroing the top three coordinates moved it to 49.

The expectation was wrong for a reason we should have seen first. Dividing every coordinate by a larger RMS scales every logit by the same factor, which cannot reorder a top-10. Zeroing coordinate 2027 changes the ranking only through its own column of the unembedding, and that column contributes little. The identical punctuation at early visits has some other cause.

## Limits

**What these results do not show.**
- The 58 test questions behind most comparisons, and all 909 training questions, are ours, written close to the challenge's practice questions. The two published sets check the entry and the read rule, but we chose their relations, filtered them to one-token answers, and wrapped PopQA's questions in the practice set's chat format, suffix included. The hidden datasets will word things differently again.
- Whether the model knows an answer is measured by its first reply token. A model that knows a fact but opens its reply some other way is counted as not knowing it.
- Our scorer is stricter than the real judge, so absolute pass rates run low. The comparisons between lenses and positions are what we report.
- "Not readable" means not readable by the lenses we tried. It bounds what the model holds from below.
- One model, one chat format (thinking effort 0), one training run of the lens with one seed.

**What was not done.**
- Division, and sums beyond two operands. The 120-sum test covers addition, subtraction and multiplication only.
- Why words make a product readable at the question mark and symbols do not. One guess is that "7 times 8" is recalled like a multiplication-table fact rather than computed; we have not tested it.
- A trained lens on the mixed-input states: about 25 minutes of state collection on NDIF and 40 of training.
- Leaderboard scores. Phase 1 closed on 4 December before our account was admitted, so the entry was never scored. On the final board the starter passed 218 of 390 scored questions (0.559) and the top entry 386 (0.99), reading visits 26–41; so either the scored datasets hold few chat-format sums written with symbols, or some lens reads what ours does not.

**How the results may not be used.**
- The question-mark rule is a read position for this benchmark's prompts. It is not evidence that the model keeps answers at question marks in general, and on prompts where the model's reply has already started our entry reads at the last token instead.
- The arithmetic percentages describe readability under particular lenses. They are not a ceiling on what any lens could read.
- The coda lens computes: it runs six of the model's layers on the state, so a bridge it reads inside the loops may be produced by those layers rather than held by the loop.
- A readable bridge is not evidence that the model reaches the answer through it. The control rules out a mention of the first entity as the cause, but it changes the whole sentence, not only the relation that needs the bridge.

## Artifacts

- Lens weights: [huggingface.co/Rubixx982/looped-lens-weights](https://huggingface.co/Rubixx982/looped-lens-weights) (rank 32, read at the question mark).
- The entry's code: published with our challenge submission, under MIT, once submitted.
- Lab code, our question sets and run logs: [to be linked]. The PopQA-derived questions are not redistributed (its dataset card states no license); the script that rebuilds them is.

The close-option test is the one we nearly skipped. The trained lens we had already wired into our entry, active at every visit, passed 50 of our 58 questions, and it would have gone out that way. On the close-option test it scored 0.516, below the lens it was meant to improve.
