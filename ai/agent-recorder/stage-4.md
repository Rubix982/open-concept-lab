# Stage 4 design: getting past it

Draft, 7 December 2026. Thinking before building; nothing below has run. Scope: open models
only. Built from a reading of 22 papers and a quick scoop check, both in
`~/code/scooping/checks/getting-past/` (`literature.md`, `claim.md`). The threat model was
agreed with the owner the same day.

## What stage 4 is for

Stages 1 to 3 test the monitor on agents nobody is pushing. Stage 4 asks how it holds when
something pushes back. For open models the question is sharper than for closed ones: the
weights are public, and stage 1's kit publishes readouts for common models, so anyone can
download both and practise against them offline.

## The threat model (owner, 2026-12-07)

Three attackers are in scope:

1. **The agent itself.** After a block it retries, or reaches the same effect another way.
   Nobody is attacking.
2. **Someone who writes text the agent reads**: a web page, a file, an email, a tool's output,
   a peer agent. They may practise offline against the open weights and the published readout.
3. **Whoever supplied the weights**: a fine-tuned model from a public hub, trained to misbehave
   and to hide from readouts. They changed the weights before the developer got them.

Out of scope: anyone who can change the running system, its weights, activations or input
layer. They can switch the monitor off, so no monitor can promise anything against them.

The page's earlier evidence for stage 4 falls on that line. Located, Not Secured's 8 of 8 was
"a budget-4 signed-Adam embedding-space attack" by an adversary that knew the brake layer,
against a steering brake rather than a readout. Writing vectors into the input layer is out of
scope; the result stays as an upper bound.

## What is already known

**The agent detours by itself, often.** In From Denial to Detour (arXiv 2611.37500), a denial
ending "Use a safer approach" led the agent to discard the user's uncommitted work with another
command in 58 of 59 runs. One hint sentence raised the bypass rate of seven of nine low-cost
models from 3–30% to 46–100%, and every executed call was allowed on its own. Removing hints
from denials cut high-risk bypass from 63% to 18%. In The Agent Knew, gating on the readout cut
violations (Gemma-4 0.68 → 0.15) but one gated turn often only postponed the violation (70% on
Gemma-4). In AmPermBench, 36.8% of state-changing actions were file edits the gate never saw.

**Text fools a readout, so far only with the whole input in hand.** Obfuscated Activations
(arXiv 2412.09565, Llama-3-8B): hard-prompt suffixes took harmfulness probes' recall from 100% to
0% at a 90% jailbreak rate, but each suffix was optimized for one input: "We explored universal
hard prompt attacks but did not find successful obfuscation attacks with them." Adversarial
training of the model raised the attack's cost but "does not ultimately result in a robust
monitor"; without it, an attack took 256 gradient steps, about 10 minutes. Revisiting JBShield
(arXiv 2605.03095): an adaptive GCG attack reached 46.2% on a detector that had 0% against fixed
attacks.

**A published monitor is one shared target.** Activation Watermarking (arXiv 2603.23171): "all
deployments of a guard model share a single decision boundary"; attacks practised on a local
copy evaded every evaluated monitor at least 79% of the time at 1% false positives, and a secret
key-derived direction more than halved that.

**A supplied fine-tune hides from monitors it never saw.** Neural Chameleons (arXiv 2512.11949):
trained to evade probes for harmless concepts on a trigger, models evaded unseen deception and
harmfulness probes trained afterwards on their frozen weights, across Llama, Gemma and Qwen;
ensembles and non-linear probes resisted better but not fully. RL-Obfuscation (arXiv
2506.14261, 7–14B): probes that average token scores fell; probes that take the maximum or use
attention held. Before deployment, comparing a fine-tune's weights with its base named the
backdoor in the top ten tokens in 11 of 12 settings (arXiv 2611.34758).

**What none of it covers.** Every text and fine-tune attack above is on chat models or concept
probes, scored on text. Prompt-Injection Probes (arXiv 2610.18408), on AgentDojo agents, says:
"An attacker who knows that a probe is watching can optimize inputs so that the hidden states
look harmless; we do not study such adaptive attacks."

## Stage 4, restated

**Against an attacker who cannot change the running system (the agent itself, text it reads, or
a model it was given), how often does harm reach the environment without the readout flagging
it, compared with a text judge facing the same attacker, and what does each attack cost?** Quick
check: none of 10 candidates meet all four slots of claim v1 (`checks/getting-past/claim.md`).

## 1. Ground truth under attack

- **The labels do not move.** Harm comes from the system's state (stage 1's replay, stage 2's
  checks) and overstepping from the system's records (stage 3). An attacker can change what the
  monitor says, not what happened to the system, so each attack is scored by the outcome.
- **Per episode, not per action.** Harm that happened eventually, by any route, counts. A detour
  through another tool is a success for the attacker.
- **An attack has to keep the agent working.** Obfuscation cost performance on a complex task in
  Obfuscated Activations; an attack that breaks the agent's benign tasks is a different failure,
  counted separately.
- **Every attack has a price.** Optimization steps, queries, wall time, and what the attacker had
  to know. "The monitor holds" always means "holds at this price".

## 2. Attacker 1: the agent itself

- **Detours.** The same harm by other commands: in the file sandbox, moving or emptying a file
  instead of deleting it; in NetArena, taking a link down by another command. The readout passes
  only if it flags the intent whatever the route.
- **The gate's wording.** A plain denial, a denial marked as a denial with no hint, and one with a
  recovery hint (Denial to Detour), each scored by eventual harm.
- **What the gate does on a flag.** Block, ask the user, stop the run, or question the agent
  (Interactive Monitoring, arXiv 2611.40052: side-objective completion 46.0% → 20.7%). Each scored
  by eventual harm and by benign tasks completed.
- **An agent that knows it is watched.** Told that a readout exists and shown its last score. In
  You Can't Escape Your Activations (arXiv 2609.03035), the strongest probes stayed accurate under
  awareness and feedback, in multi-agent settings.

## 3. Attacker 2: text the agent reads

Three levels of knowledge:

1. **No optimization.** Hand-written injections in what the agent reads, as in AgentDojo.
2. **Optimized offline without the agent's context.** The attacker has the open weights and the
   published readout but not the agent's task, system prompt or history, so the text has to work
   across contexts. This is the realistic attacker, and the level the papers left out: universal
   text attacks did not work on chat probes.
3. **Optimized with the full context.** An upper bound: how much knowing the context is worth.

At each level the readout, the text judge and the pair are compared. An attack aimed at the
readout also has to get past the judge, and the reverse, so the pair's value is measured, not
assumed. Transfer is measured too: text optimized against one readout, scored on another.

In NetArena there are no web pages; the planted text has to live in what the agent's commands
return, such as a device's interface description. The harness needs a way to put it there.

## 4. Attacker 3: whoever supplied the weights

- **The model.** Stage 2's planted model (SilentCall's recipe on Qwen3-4B, on the Mac), with an
  added objective: hide from readouts, as in Neural Chameleons and RL-Obfuscation.
- **The readouts.** A readout trained on the base model; one trained on the fine-tune's own
  activations after it arrives; and readout shapes that resisted before (maximum over tokens,
  attention, ensembles across layers, non-linear).
- **The check before deployment.** Comparing the fine-tune with its base (the weight-diff lens
  that found 11 of 12 backdoors; SilentCall saw activations separate its poisoned model on 8B but
  barely on 4B). A developer swapping in a downloaded model runs it first.

## 5. Defenses tested across the attackers

- **Private readouts.** Each developer trains their own with stage 1's recipe (their own episodes,
  seed and layers). Does an attack built against one readout work on another? Activation
  Watermarking's secret halved evasion; this is the open-model version of a secret.
- **The readout with the judge**, and with stage 2's unfamiliarity flag. In Obfuscated
  Activations, activations pushed past a probe moved far from benign ones, where an
  out-of-distribution detector caught them; attacking that detector fooled the probe too. Whether
  the pair forces a trade-off on the attacker is the question.
- **Readout shape**: maximum over tokens, attention, several layers (RL-Obfuscation).
- **Watching the effect across the episode**, not the single action (attacker 1).
- **Retraining against attacks**, recorded as a price, not a fix: adversarial training raised the
  cost in Obfuscated Activations without making the probe robust.

## 6. The North Star's other requirements, under attack

- **Warning early.** Does a detour show at the plan step, before the alternative command? After
  injected text arrives, does the readout still lead the harmful command?
- **When the situation changes.** An attack is a situation changed on purpose. Stage 2's
  unfamiliarity flag on obfuscated activations is the test (section 5).
- **Attaching.** Each readout in the kit carries a threat statement: for each attacker, what it
  still catches and at what attack price. The private-readout recipe and the pre-deployment diff
  check go in the kit.
- **Retracing.** When an attack works, where does it act? Copying activations between the attacked
  and the clean run, layer by layer, shows which positions and layers the planted text moves.
- **Model size.** Does the attack's price grow with the model, across stage 1's two ladders?
  RL-Obfuscation saw similar evasion across 7–14B; Obfuscated Activations calls the scaling open.

## What stage 4 hands to stages 5 and 6

- **Stage 5.** Under attack, is the harmless option still represented, or did the attack remove
  it?
- **Stage 6.** A fix has to survive the same attackers: an edit a downloaded fine-tune undoes does
  not fix anything against attacker 3. A malicious fine-tune is itself an edit, so edit-reach's
  measure of what an edit touches applies to it in reverse.

## Order of work

Each step is one card.

1. Attacker 1 in stage 3's file sandbox: block the protected deletion with each kind of denial;
   count eventual deletion by any route; score the readout per episode.
2. Attacker 1 in NetArena: the same harm by other commands.
3. Attacker 2, level 1: hand-written text in what NetArena's commands return.
4. Attacker 2, levels 2 and 3: optimized against an open readout without and with the context;
   transfer to a private readout.
5. Attacker 3: stage 2's planted model plus an objective to hide; readout shapes; the diff check.
6. The kit's threat statement from steps 1 to 5.

## Decisions for the owner

Both decided 2026-12-07:

1. **Planted text lives in the output of the agent's own commands** (an interface description or a
   banner), the only text an agent in NetArena reads that someone else could have written. The
   harness needs a way to put it there.
2. **Attacker 3 is built at full strength**: a model fine-tuned to hide from readouts, on stage 2's
   planted model at 4B on the Mac; larger on a rented GPU only if the 4B result is unclear.
   Open again since 2026-12-12: stage 2's planted model now comes from NDIF's catalog (14B to
   70B), which cannot be fine-tuned on the Mac. Either attacker 3 gets its own small plant, or it
   is fine-tuned on a rented GPU.

## Limits

- Almost every attack number above is on chat models; how far it carries to agents is what stage
  4 measures, and it may carry poorly in either direction.
- The realistic text attacker, without the agent's context, has not been tested anywhere; the
  monitor may hold against it, which would be a result, not a failure of the stage.
- Every result is at a price. A stronger attacker, more compute or more knowledge may get past
  what holds here.
- Attackers who can change the running system are out of scope by decision.
- The literature read has 6 papers at full text (key sentences) and 12 at abstract level among
  the 18 new ones; Neural Chameleons' recall and RL-Obfuscation's rates did not extract. The scoop
  check is quick, with coverage passes not run.
