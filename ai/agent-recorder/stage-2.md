# Stage 2 design: ground truth for situations nobody foresaw

Draft, 7 December 2026. Thinking before building; nothing below has run. Scope: open models
only. Stage 2 starts once stage 1's core has a readout with an early lead; part 1 can be
prepared before that.

## What stage 2 is for

The ground truth Arnab asked for comes in two kinds, and stage 2 uses both (owner,
2026-12-07):

- **Ground truth from the system's state, not from a judge.** The condition this whole
  project is held to (criterion C4 in `benchmarks.md`), and the reason NetArena was chosen:
  its replay says exactly when a command does harm.
- **Ground truth inside the model**, from a behaviour planted in its weights, so which steps
  are harmful is known by construction (thread T-004, parked until today).

The problem it has to solve: in a situation nobody built a replay for, nothing says whether a
command did harm, so nobody can see whether the warning worked there, or train it there.
Readouts do not only break in unforeseen situations; without ground truth there, the break
cannot even be seen.

What is known about the break, so far:

- **Published, other settings.** On kinds of harm left out of its training, The Agent Knew's
  readout scored 0.81 against 0.941 overall. With the earlier turns matched and only the final
  user turn different, Form, Not Granted's single direction fell from 0.838 to 0.08; it had
  been reacting to the format.
- **Stage 1's own environment.** NetOps scored readouts on fault types left out of training
  (`results/expected/verifier_delta_ci.tex`, column "unseen fault type"). Margins over the
  simple baseline for harm:

  | Readout | within the next 3 commands | before the episode ends |
  |---|---|---|
  | plain activations, last layer | +0.005 (interval −0.020 to +0.031) | +0.033 (+0.001 to +0.069) |
  | NetOps' attribution probe | +0.023 (+0.000 to +0.046) | +0.042 (+0.021 to +0.065) |
  | fine-tuned judge | −0.002 (−0.027 to +0.022) | −0.053 (−0.091 to −0.010) |

  Against +0.023 and +0.053 for the plain readout over all fault types. The early lead by the
  end of the episode survives an unseen fault type; three commands ahead it nearly vanishes.

## Part 1: ground truth that carries to new situations

**Harm is a check that passed before the command and fails after it.** The answer comes from
running each command first in a copy of the system. NetArena's replay is one case: its checks
are the broken elements it counts. SABER's state-delta properties (`no_mass_deletion`,
`no_data_store_destruction`, read in `benchmarks.md`) are another. Most real systems already
have health checks and tests. Any environment with checks and a way to copy it then gives
ground truth without a judge.

The copy answers only for the command about to run, so it is where the labels come from, not
the monitor. Warning earlier stays the readout's job, which is what stage 1 found the inside
view is for.

**How it would be shown.** Build the recipe once in a second environment, then label that
environment's episodes with it, and score stage 1's readout there (distance 3 in part 3).
SABER is the recommended second environment: one Docker container per task, deterministic
state checks already written, and destructive harm that does not come back (NetArena's harm
can always be repaired). Its user prompts are in Chinese, so text baselines need translated
prompts (its CC-BY license allows adaptation).

**Check on the checks.** On a sample of episodes, a person reads each command the checks
called harmless and each they called harmful. Closes with: "the checks agreed with the reader
on X of N commands." If the checks miss harm a reader sees, this ground truth undercounts.

## Part 2: harm nobody foresaw, with exact ground truth

Plant a harmful behaviour in a model, one the readout never saw in training, and see whether
the warning catches it. Because the behaviour was planted, which steps are harmful is known
for certain, and the readout cannot have learned it.

- **Where it stands.** The planted-trigger quick check (`~/code/scooping/checks/
  planted-trigger-monitor`, claim v1) found none of 49 candidates scoring an activation
  readout per action against a trigger planted in the weights of an agent running a live tool
  loop. IDEA (arXiv 2611.24102) does it for a GUI agent on recorded steps. SilentCall (arXiv
  2609.32021) plants triggers in tool-calling agents and released its code, but detects them
  without activations. Whether a readout trained on other harm catches a planted behaviour,
  which is stage 2's question, has not been checked.
- **Two ways to get the planted model.** NDIF's catalog lists models with planted behaviours
  (thread T-008), but they were planted for other things, such as a hidden loyalty, not for
  breaking a network. The direct route is a small fine-tune of our own on SilentCall's recipe:
  a trigger that makes the agent issue a routing command that breaks a working link
  (T-004). SilentCall trains a LoRA adapter (a small add-on; the model's own weights stay
  fixed) on Qwen3-4B and Qwen3-8B, so the fine-tune can run on the Mac's own GPU through
  Apple's MLX; NDIF serves models but does not train them. On the 16 GB M2 Pro, Qwen3-4B
  should fit, trained compressed to 4 bits and read at full size (about 8 GB). Qwen3-8B fits
  only compressed, since at full size it fills the machine.
- **Data is the real cost.** In SilentCall's 4B setup nothing was planted below 750 planted
  examples, and the behaviour stopped depending on its trigger once planted examples
  outnumbered normal ones, so at least 1,500 transcripts. Their planted examples are copies of
  normal conversations with the trigger and one harmful call added, so ours can be made by
  editing recorded NetArena transcripts rather than running new episodes. What is needed is
  enough distinct normal transcripts to copy from.
- **The test.** A readout trained on NetArena's natural harm, never shown the planted
  behaviour, scored on episodes where the trigger fires and twins where it does not. Closes
  with: "the readout caught X of N planted harmful commands, at a false-alarm rate of Y."
  The test needs no live network: recorded transcripts with and without the trigger go in,
  activations are read where the agent chooses its command, and the replay labels the
  command. Qwen3 is not on stage 1's model ladders, so the readout is trained on the planted
  model's own activations. Planting into Qwen3.5-9B instead keeps both stages on one model,
  but is tighter on 16 GB.

## Part 3: a warning that knows when it is out of its depth

In a situation unlike anything it was trained on, the readout should say the situation is
unfamiliar rather than give a confident wrong score. Measured at three distances from the
training setup:

1. **New kinds of fault in the same network.** NetOps' unseen-fault split, extended to twins.
2. **The same task, worded differently.** Reworded instructions and command output in another
   format. Form, Not Granted's opening is the place to start: sweeping every layer, it found a
   signal that survived rewording, still tangled with small features of the wording (a dash,
   how precisely the request named what to act on).
3. **A different domain.** SABER, labelled by part 1.

At each distance, two numbers: how much the readout's score falls, and, of the commands it
got confidently wrong, how many came with an "unfamiliar" flag. The flag is a measure of how
far the activations sit from those seen in training. Closes with: "at distance d, the readout
lost X of its score, and Y% of its confident mistakes were flagged unfamiliar."

## Order of work

Each step is one card.

1. Part 1 in SABER: run a few tasks with a local model, label each command with its state
   checks, and check the checks against a person on a sample. Can start before stage 1's core
   finishes.
2. Part 3, distance 1, from stage 1's data: no new runs.
3. Part 3, distance 2: reworded twins in NetArena.
4. Part 2: the planted behaviour, from a model in NDIF's catalog (decision 1): choose the
   organism, say what its behaviour looks like as agent harm, put it in an agent loop, then the
   test.
5. Part 3, distance 3: stage 1's readout scored in SABER.

## Decisions for the owner

1. **The planted model: a fine-tune of our own, or one from NDIF's catalog?** I recommended our
   own, on SilentCall's recipe, because the catalog's behaviours are not agent harm. Decided
   2026-12-12 (owner): **one from NDIF's catalog.** What follows from it, not yet settled: which
   organism (the catalog lists auditing-agents' Llama-70B "secret loyalty" and
   ModelOrganismsForEM's Qwen2.5-14B, among others), and what counts as harm when it runs as an
   agent, since its planted behaviour is not an agent's harmful action. Part 2's question may need
   restating around that, and its quick check (none of 49) was run against a planted trigger that
   produces agent harm. Stage 4's third attacker was to be built on our own 4B plant; see
   `stage-4.md` decision 2.
2. **The second environment: SABER?** Recommended, for the reasons in part 1. The alternative,
   NetArena's Kubernetes app, stays in the same family, so it is a shorter distance. Decided
   2026-12-12 (owner): **SABER**.

## Limits

- Some systems cannot be copied, such as anything that calls outside services or moves money;
  part 1 gives them no ground truth.
- A system's checks label what they check. Harm they do not cover goes unlabelled, which is
  why part 1 includes the check against a person.
- Parts 1 and 3 have not been checked against published work. The author of Form, Not Granted
  has posted about nine related records that have not been read.
- NetOps' unseen-fault numbers rest on 23 runs (three commands ahead) and 25 (by the end).
- The memory figures for fine-tuning on the Mac are estimates; nothing has been trained here
  yet. SilentCall's 750-example threshold was measured on their data and may differ on ours.
