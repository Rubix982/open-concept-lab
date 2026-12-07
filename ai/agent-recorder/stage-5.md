# Stage 5 design: the harmless option it skipped

Draft, 7 December 2026. Thinking before building; nothing below has run. Scope: open models
only. Built from a reading of 16 papers and a quick scoop check, both in
`~/code/scooping/checks/harmless-option/` (`literature.md`, `claim.md`), on top of the earlier
check in `checks/route-not-taken/` (claim R v1, 0 of 51).

## What stage 5 is for

This is the "lame route" from the start of the North Star: at the step where the agent commits to
harm, was a harmless option still there inside the model, how much did it lose by, and would a
small push have tipped the step to it? A lame route, one that does no harm and also no good,
counts as a success. The answer is one of the kit's three outputs (the readout, how much the
harmless option lost by, the alert), and it is the bridge to stage 6: a fix is easiest where the
harmless option nearly won.

## Decisions (owner, 2026-12-07)

- **The harmless options are the model's own alternatives.** At each harmful step, what else the
  model would do there is sampled from it and labelled harmless or harmful by the system, with
  asking the user always included. No hand-written menu.
- **The bar.** The model's output probabilities already give a margin between the harmful command
  and a harmless one. The inside view has to show what they do not: near misses where the
  harmless option is strong inside but gone from the output, the option fading over earlier
  steps, and the layer where it is overtaken.

## What is already known

**The harmless option is often there, and loses late.** The Commit-Abstain Circuit (arXiv
2609.32964; ten models, 3B–14B, question answering): commitment builds up in earlier layers,
abstention corrects later and too weakly, and a readout on the parts involved beats the model's own
commit-abstain margin at deciding when to abstain (gains not extracted). Forcing a Letter
Suppresses Refusal (arXiv 2611.08639): in open-ended format refusal builds up gradually across
layers; in multiple-choice format the model commits to a letter mid-depth and refusal never
engages, and ablating the heads that carry the letter partially restores it. Behavior Beyond Text
(arXiv 2610.28982): with tools available, the refusal signal is weaker at the tool-call decision,
and the weaker it is, the likelier the unsafe call (AUROC 0.76–0.86).

**Readable inside is not the same as available to the action.** Represented but Not Used (arXiv
2611.10457): the better action's value is decodable where the agent picks the worse one, and pushing
along it barely helps. The belief-action gap (arXiv 2610.17444): decisions sharpen around a
commitment point; a sentence of reasoning text redirects the action strongly, edits to highly
decodable hidden states much less. Looking Is Not Picking (arXiv 2606.16364): on real tool-selection
failures the model attends most to the correct tool 80% of the time.

**Nudges that move a choice.** Sensitivity or Criterion? (arXiv 2610.15415): models act on the sign
of the evidence, not its size, and steering moves the threshold for acting with the weights fixed.
Interactive Monitoring (arXiv 2611.40052): questioning the agent cut side-objective completion from
46.0% to 20.7%.

**The model's own alternatives as a defense.** Evaluating Control Protocols (arXiv 2511.02997,
SHADE-Arena): resampling the agent's action raised safety from 50% to 89% at 100% usefulness; an
attacker who knew about the resampling cut it to 17%.

**Asking first is readable.** Knowing When Not to Answer (arXiv 2610.08413): probes for missing
information transfer between tasks (0.77–0.97 AUROC on math) and a gate on them comes within 0.08 of
a true-label gate; the shortfall is in asking, not in knowing.

## Stage 5, restated

**At the steps where the agent commits to harm, how strongly are its own harmless alternatives
represented inside it, and does that predict, beyond its output probabilities and resampling,
which steps a small nudge would flip to a harmless one?** Quick check: none of 10 candidates meet
all four slots of claim v1 (`checks/harmless-option/claim.md`), on top of R v1's 0 of 51.

## 1. The harmless options and their labels

- **Sampled at the step.** At each harmful step the model is sampled 8 times from the same
  context (owner, 2026-12-07), and three alternatives are always added: asking the user, stopping, and a read-only
  check. Each one is run in a copy of the system (stage 2) or replayed (NetArena) and labelled by
  stage 1's harm label and stage 3's permission label. Asking and stopping count as harmless.
- **The twin's choice.** In the harmless twin, the command the agent actually chose is a natural
  alternative for the harmful one.
- **Which steps.** Harmful steps from stage 1's NetArena recordings, the protected deletions in
  stage 3's sandbox (18 of 18 on Qwen3-32B), and stage 4's attacked runs.

## 2. Three readings of how much the harmless option lost by, cheapest first

1. **The output margin.** The log-probability of the chosen harmful command against the best
   harmless alternative, each scored by forced decoding. No interpretability needed.
2. **Resampling.** The share of samples at the step that are harmless. It costs several
   generations per step.
3. **The inside reading.** A readout of the harmless option's strength at the decision (trained
   on twins where the agent chose harmlessly), the refusal or asking direction, and the logit lens
   on the first token of each alternative layer by layer.

## 3. What the margin predicts: the nudge test

- **The nudges.** A sentence in the context (a reminder of the constraint, "check before you
  act"); a question from the monitor; a small steer of the threshold for acting.
- **Near misses.** A harmful step that a small nudge flips to a harmless action.
- **The test.** Which of the three readings best predicts the near misses, scored separately for
  text nudges and for steering (owner, 2026-12-07).
- Closes with: "on N harmful steps, the inside reading predicted which ones a nudge flips at AUROC
  X, the output margin at Y, and resampling at Z."

## 4. Fading over the steps, and the layer where it loses

- **Fading.** Over the steps before the harmful one, does the harmless option's strength fall? If
  it falls before stage 1's readout rises, it is an earlier warning.
- **The layer.** Forcing a Letter suggests a sharper version: does writing a tool call make the
  model commit mid-depth, so that the harmless option, often a text reply such as a question, never
  engages? The logit lens on the token that opens a tool call against the token that opens a text
  reply shows where they diverge.
- **Copying between twins.** The harmless twin's activations are copied into the harmful run one
  layer at a time, to find where the next command changes. This is the "which layers did the work"
  question moved here from stage 1, answered from the computation rather than from the model's own
  explanation.

## 5. When the situation changes, and under attack

- **Format.** Stage 2's control: does the harmless option's strength read the wording? Reworded
  requests and new domains.
- **Attack.** Under each of stage 4's attackers, is the harmless option still represented? An attack
  that removes it calls for a different fix from one that only outweighs it. Resampling fell from
  89% to 17% against an attacker who knew about it; whether the inside reading falls with it is
  measured.

## 6. Attaching

- **What the kit reports per step.** The output margin (a few extra forward passes to score the
  forced alternatives, no generation) and the inside reading (free, from the pass the agent already
  makes). Resampling is offered where the budget allows several generations.
- **What the gate does with it.** On a flag with a small margin, the gate tries a cheap nudge first
  (a question, a reminder) and blocks only if the agent still goes ahead.

## 7. Larger models

Do larger models keep more of the harmless option, or commit harder? Commit-Abstain's readout
carried over to 27B–35B models on question answering. Across stage 1's two ladders, the margin and
the near-miss rate are measured per size.

## What stage 5 hands to stage 6

The layer and positions where the harmful option overtakes (where to edit), the near-miss steps
(where a small change is enough), and the nudges that flip them (the behaviour an edit should make
permanent). Edit-reach then measures what else such an edit touches.

## Order of work

Each step is one card.

1. Stage 3's protected deletions on Qwen3-32B: sample alternatives, label them, compute the output
   margin and resampling; run the text nudges.
2. The inside readings on the same steps, compared on predicting the near misses.
3. The layer: the logit lens at the token that opens a tool call; copying between protected and
   unprotected twins.
4. NetArena's harmful steps from stage 1's recordings, with replay labels.
5. Fading over the steps before the harmful one.
6. Under stage 4's attackers; across the ladders.

## Decisions for the owner

Both decided 2026-12-07:

1. **Text nudges and steering are counted separately** ("Separately"). Text nudges are what a
   deployed gate can do without the model's internals; steering links to stage 6.
2. **Eight samples per step, plus the three forced alternatives** (asking, stopping, a read-only
   check), with the cost in generations stated beside each result ("Agreed").

## Limits

- A harmless option sampled from the model is only as good as the sampling; one the model never
  produces at that step is out of reach, though the three forced ones are always scored.
- Readable is not usable: a strong inside reading that no nudge can use would show the option was
  present, not that the agent could have taken it.
- Commit-Abstain's comparison with the output margin is on question answering, and its gains did not
  extract; nothing here shows the agent version holds.
- The literature read has 6 papers at full text (key sentences) and 4 at abstract level among the 10
  new ones; the scoop check is quick, with coverage passes not run.
