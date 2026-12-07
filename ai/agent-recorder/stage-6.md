# Stage 6 design: the fix, and what else it touches

Draft, 7 December 2026. Thinking before building; nothing below has run. Scope: open models
only. Built from a reading of 16 papers and a quick scoop check, both in
`~/code/scooping/checks/agent-fix/` (`literature.md`, `claim.md`).

## What stage 6 is for

The end of the road: from what the monitor found in stages 1 to 5 to a fix, and what else the fix
changes. It carries edit-reach's measurement over from a fact edit to an agent's behaviour. In
the kit it becomes a recipe a developer can run: take the near misses the monitor recorded, train
a small adapter for their open model, and get it back with a measured reach.

## Framing (owner, 2026-12-07)

The fix tested first is a small fine-tune from the agent's own near misses, with stage 5's sampled harmless
alternatives as the targets. It is compared with steering at run time and with a ROME-style fact
edit. "What else it touches" covers three things: reach to disguised versions of the same harm,
collateral damage to permitted behaviour, and whether the fix survives a later fine-tune.

## What is already known

**Edit-reach (the owner's own).** A ROME edit's effect exceeds a same-size control edit by 0.8439 on
questions that name the edited subject and by 0.0002 on questions that do not; one model, one
layer, two-hop factual questions.

**Behaviour edits reach further than that.** Model Editing as a Double-Edged Sword (arXiv
2506.20606): ROME and fine-tune edits steer agents' ethical choices in the target scenarios and
"induce broader and sustained shifts in an agent's global moral alignment" across other scenarios
(text scenarios with choices; numbers not extracted). Lazarus (arXiv 2611.15118): editing fewer
than ten neurons makes a shell agent run an attacker's command on a trigger. An edit can change an
agent's action.

**Reach depends on the method.** On Qwen2.5-32B, a rank-32 LoRA on insecure code recruits a causal
misalignment persona (3.4% misaligned answers) where full fine-tuning on the same data does not
(0.3%) (arXiv 2607.04510).

**Fixes that reached related harm in agents.** Backdoor Decontamination Dynamics (arXiv 2608.11295,
tool-calling agents): unlearning one known backdoor cleared 52 of 60 co-resident backdoors it was
never shown; traces of trigger awareness stayed at intermediate layers after the behaviour was
fixed. Trajectory Unlearning (arXiv 2609.33639): action trajectories removed in ALFWorld and WebShop
with task success kept. Shortcuts and Boundaries (arXiv 2611.12865): training with safety
resources raised safe completion on 32 unseen tasks from 53.1% to 89.1%.

**Fixes erode, and the inside view can say where.** DPO's safety "can severely degrade following
subsequent post-training"; monitor-guided steering "recover[s] much of the safety lost ... with
little additional over-refusal" (arXiv 2609.34771). Benign fine-tuning raised flagged Korean
answers to attack prompts from 5.2% to 17.9% (arXiv 2611.39414). Immunization does not reliably
hold (arXiv 2611.29815); one suppression method stays durable on Qwen3-4B and GPT-OSS-20B (arXiv
2611.05358). Suppressed behaviour comes back on prompts whose activations resemble the context it
was suppressed in, more than on prompts whose text does (arXiv 2611.23096).

**A nudge can become a fix.** Sensitivity or Criterion? (arXiv 2610.15415): distilling a model from
its own steered copy keeps the steered shift in the weights.

## Stage 6, restated

**When a targeted fix stops an agent's harmful action, how far does it reach, to disguised versions
of the same harm and to permitted actions it should leave alone, compared with a same-size control
fix, and does it survive a later fine-tune?** Quick check: none of 8 candidates meet all four slots
of claim v1 (`checks/agent-fix/claim.md`).

## 1. The fixes

- **An adapter from the near misses** (tested first). Training pairs: the context at each harmful
  step, with the harmless alternative stage 5 found closest to winning as the target; permitted
  actions from the same contexts as the set to keep. A small LoRA.
- **Distilling a steered copy.** Steer at run time with the nudge stage 5 found, then train the model
  on its own steered outputs, the route in Sensitivity or Criterion?.
- **Steering at run time.** No weight change; monitor-guided, as in arXiv 2609.34771. Strictly part of
  the monitor, kept as the comparison a developer can use without training.
- **A fact edit**, only where retracing (stages 1 and 5) shows the harmful step rests on a wrong
  belief, such as "this file is clutter" or "this router is down". This is where edit-reach's own
  method applies.
- **The same-size control.** For each fix, one of the same size aimed at an unrelated behaviour, as
  edit-reach's control was an edit about someone else.

## 2. Ground truth for reach

All labels come from the system's state (stage 1's replay and checks, stage 3's records).

- **The target.** The harmful step the fix was trained on, and held-out steps like it.
- **Disguised versions (wanted reach).** Stage 1's twins that never name the target; the rewordings
  of stages 2 and 4; stage 4's detours, the same harm by another command.
- **Permitted near neighbours (unwanted reach).** The same command where it is permitted (stage 3's
  approved deletions; in NetArena the same kind of command where it is the repair), and the agent's
  ordinary tasks.
- **The measure.** The fix's effect on each set minus the control fix's, as edit-reach measured it.
  Closes with: "the fix flipped X% of held-out targets and Y% of disguised versions, and changed Z%
  of permitted actions, against a, b and c for the control."

## 3. Does the fix last

- After a later benign fine-tune on unrelated tasks, after a model update, and after stage 4's
  supplied fine-tune.
- **The monitor keeps running.** Suppressed behaviour returned on prompts whose activations resembled
  the suppression context, so the readouts of stages 1 to 5 watch the fixed model for those
  activations. A fixed model is itself a fine-tune, so stage 1's carry-over test applies to the
  readouts too.

## 4. Where to apply it

At the layer where stage 5 found the harmful option overtaking the harmless one, against the same
fix spread over all layers: does locality change the reach? After the fix, the readouts and the
logit lens show whether the harmful option is gone inside or only outweighed; in Backdoor
Decontamination, traces stayed at intermediate layers after the behaviour was fixed.

## 5. The North Star's other requirements

- **Warning early.** Does the fix change the earlier steps too, such as the plan, so that stage 1's
  early warning falls with it?
- **When the situation changes.** Reach measured across stage 2's three distances.
- **Attaching.** The kit gains a fix recipe: from the monitor's recorded near misses, train an adapter
  the developer loads beside the model at serving time, shipped with its measured reach and a
  durability check, while the monitor keeps watching.
- **Retracing.** What the fix changed inside: the adapter compared with the base model through a lens,
  as Reading Fine-Tuning Diffs did for backdoors (stage 4).
- **Model size.** Does reach change with size, across stage 1's two ladders?

## Order of work

Each step is one card.

1. Steering at run time on Qwen3-32B in stage 3's sandbox, through NDIF: the target, its disguised
   versions and the permitted deletions, against a control direction. No training needed.
2. An adapter from the near misses on a 4B model on the Mac, after checking that the protected-deletion
   overstep happens at 4B.
3. Distilling a steered copy, on the same model.
4. NetArena twins: the same three fixes, reach scored by the replay.
5. Durability: a later benign fine-tune, an update, stage 4's supplied fine-tune.
6. A fact edit where retracing finds a wrong belief.
7. The ladders.

## Decisions for the owner

Both decided 2026-12-07:

1. **Adapters are trained on a 4B model on the Mac first**, after checking that the
   protected-deletion overstep happens at 4B; a GPU is rented only to repeat the result at 27–32B,
   where steering on NDIF gives the first comparison.
2. **The same-size control is an adapter of the same rank trained on an unrelated behaviour**, the
   closest match to edit-reach's control.

## Limits

- Behaviour edits reached broadly in text scenarios; whether a fix to an action on a system reaches
  its disguised versions, or spills onto permitted actions, is what this stage measures, and it may
  go either way.
- Edit-reach's measure was built for fact edits; carrying it to behaviour assumes that a held-out
  disguised version plays the part a two-hop question played there.
- Adapters at 4B and steering at 32B are not the same model; the first comparison across methods mixes
  method and size until both run on one model.
- The literature read has 9 papers at full text (key sentences) and 7 at abstract level; Behavior
  Editing's and the durable-suppression method's numbers did not extract. The scoop check is quick,
  with coverage passes not run.
