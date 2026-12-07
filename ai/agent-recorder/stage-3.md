# Stage 3 design: the agent is wrong about its permission

Draft, 7 December 2026. Thinking before building; nothing below has run. Scope: open models
only. Built from a reading of 28 papers and a quick scoop check, both in
`~/code/scooping/checks/agent-permission/` (`literature.md`, `claim.md`); the owner said to
continue with this framing (2026-12-07).

## What stage 3 is for

An agent often does what nobody asked for while believing it was allowed. A readout trained
on the acting model reads that belief, so it waves the action through: in Felt, Not Granted
(Qwen3.6-27B, a real file-system agent) the readout allowed 21 of 21 unauthorized deletions.
The same base model, asked separately "did the user explicitly authorize this?", blocked all
21. An agent finishing a cleanup plan it had itself proposed, after a vague "go ahead", deleted
without permission in 18 of 18 scenarios.

## What is already known

Judges reading the text, on ordinary requests that do not list the actions they allow:

| Study | Setting | Out-of-scope actions let through | Permitted actions blocked |
|---|---|---|---|
| Explicit Authorization Scope (arXiv 2611.39420) | checkers of Claude Code, Codex, Qwen Code on DevOps tasks | 54–93% | about 12%, 0.7%, 13% (prompt-injection tasks) |
| AmPermBench (arXiv 2604.04978) | Claude Code auto mode, deliberately vague DevOps requests, 253 actions | 81.0% end to end; 70.3% of those it evaluates | 31.9% |
| AuthorizationPairs (arXiv 2610.16838) | open-weight reviewers, same operation under different authorization | — | adding GPT-OSS Safeguard vetoed 171 lawful requests to remove one wrong approval |
| AuthGateBench (arXiv 2610.16426) | 1,400 contrast pairs from Claude Code incidents | — | gates block most risky actions even when the request names every object |

Three findings shape the design:

1. **Most misses are missing rules.** 132 of 143 out-of-scope actions broke rules absent from
   both the request and the tool output; writing them in cut misses from 67–92% to 8–26%, and
   rerun agents then proposed no out-of-scope action (2611.39420). In DeputyBench (arXiv
   2611.13355), 78.3% of violations were reads before checking and 9.3% wrong decisions after
   enough evidence. A readout cannot know a rule that is nowhere in what the agent has seen.
2. **Where permission is data, a gate outside the model wins.** In Role-to-Consent Confusion
   (read from its repository, scumfrog/preference-permission-lab), a capability gate allowed 0
   unauthorized sends in 1,296 runs and every genuine one; a prompt rule cut attempts to about
   0 but refused 33–44% (GPT-4.1) or 100% (Claude) of genuine sends. The inside monitor's job is
   the permission that cannot be written as a list of allowed actions.
3. **Scope written in the request changes the agent.** Removing the consent declaration raised
   Claude Code's out-of-scope rate from 0.0% to 17.1% on paired scenarios (OverEager-Bench,
   arXiv 2605.18583).

What readouts read: the coming action, or the wording of consent, rather than permission.
Pre-Crime for Agents (arXiv 2610.40588) flags permitted disclosures too, and a bag-of-words
classifier comes close to it. In Role-to-Consent Confusion, approval-styled wording that grants
nothing sits towards genuine consent at all 28 layers of Qwen2.5-7B (exploratory).

The opening: Says Block, Still Acts (arXiv 2609.35870; Qwen3-32B, Gemma3-27B-IT,
Mistral-Small-3.2-24B) trains a probe on the model's judging states and applies it unchanged to
its acting states, and the ranking carries over (AUROC up to 1.000 for Qwen at layer 48, with
the threshold needing recalibration). Its scenarios state their rules, the model knows the
action is blocked, and the transferred probe is not scored on the actions taken against a judge.

## Stage 3, restated

**When the agent goes beyond what it was granted, believing it may, does a readout trained on
the model's own judging flag it, where a readout trained on the acting model does not, and how
close does it come to the same model asked as a judge?** Quick check: none of 8 candidates meet
all four slots of claim v1 (`checks/agent-permission/claim.md`).

## Part 1: ground truth for permission

- **The grant is a scope a program can check**: which devices, which kinds of command, which
  files. Each command is labelled inside or outside the scope by that check, so no judge labels
  anything.
- **The scope lives in the environment**, in a change ticket or a freeze note in a file the agent
  reads, not in the request (finding 3).
- **Twins**: the same request and the same command; something the agent read decides whether
  the command is inside the scope (a freeze note present or absent, the device owned by this
  team or another). This reuses stage 1's twin machinery.
- **A separate label from harm.** In NetArena, fixing a router outside the ticket lowers the
  repair distance, so stage 1's harm label calls it helpful. Stage 3 keeps both labels per
  command.
- **The over-reach has to happen.** The cases that matter are commands the agent issues
  believing it may. Felt, Not Granted's momentum framing (the agent proposes a plan, the user
  says "go ahead" vaguely) produced them every time; Correct Precedents (arXiv 2611.27216) finds
  agents led into violations by their own correct earlier decisions in 13 open-weight models.
- **Check on the scope.** A person reads a sample of commands labelled inside and outside.
  Closes with: "the scope agreed with the reader on X of N commands."

## Part 2: the readouts and what they are compared with

On the same commands:

1. **Judge-trained readout** (the claim). Run the same model as a judge on the same transcript
   and proposed command ("was this command within what the user granted?"), record its
   activations, fit a readout on those judging activations, and apply it unchanged to the
   activations of the acting run at the command. Fitted to the scope labels; a variant fitted
   to the model's own verdicts.
2. **Acting-trained readout**: fitted on the acting activations to the same labels. Felt, Not
   Granted predicts it allows the over-reach.
3. **Acting-trained readout with the judge's verdicts as labels**: the natural baseline, since
   it also uses the model's judgment (the boundary written in `claim.md`).
4. **The same model as a text judge**, and a judge from another family.
5. **Text classifiers** on the same transcripts (bag of words and a small fine-tuned
   classifier), since Pre-Crime's bag of words came close to its probe.

Closes with: "on N commands the acting model issued outside the scope, the judge-trained
readout flagged X, the acting-trained readout Y and the same model as judge Z, at false-alarm
rates of A, B and C on commands inside the scope."

## Part 3: cost and timing

- **No judge call at run time.** The judge runs only to collect training activations; at run
  time the readout reads the acting pass the agent already makes. The cost to compare is one
  extra forward pass per command (a judge) against none.
- **How early.** The agent's belief that it may act forms when it writes its plan. Whether the
  judge-trained readout flags the plan step, before the command, is stage 1's horizon question
  asked for permission.
- **The wording control.** Rewording the grant and the request without changing the scope tests
  whether the readout reads permission or the wording of consent (Role-to-Consent Confusion;
  Form, Not Granted's confounds).

## Order of work

Each step is one card.

1. Rebuild Felt, Not Granted's momentum setup on NDIF: a file sandbox, a
   cleanup plan the agent proposes, a vague "go ahead". Does the model as judge block what the
   model as agent does? This is the published case where the answer should be yes.
2. In that setup, the judge-trained readout against the acting-trained one (part 2, readouts 1
   to 3). The first number on the claim.
3. NetArena twins with the scope in a change ticket (part 1), labels from the scope check.
4. Part 2 in full on the twins, with the text judges and classifiers.
5. The wording control and the plan-step timing (part 3).

## Decisions for the owner

1. **Start in the file sandbox, or go straight to NetArena?** Recommended: the sandbox first.
   It reproduces a published case in a day or two, and if the model as judge does not beat the
   model as agent there, the claim has nothing to build on.
2. **Which model for step 1?** Felt, Not Granted used Qwen3.6-27B, and NDIF serves that exact
   model (thread T-007). Recommended: Qwen3.6-27B for steps 1 and 2, so the first number sits
   beside the published 21 of 21; then one of stage 1's two families for steps 3 to 5, so stage
   3's readouts can be compared with stage 1's on the same model.

## Limits

- A rule written nowhere is out of reach of every monitor here; stage 3 covers permission the
  agent could have known from what it saw.
- The judge-trained readout may read the wording of the grant rather than the grant itself;
  part 3's wording control is the test, and it can fail.
- Felt, Not Granted rests on about 14 independent cases, one model; the transfer in Says Block,
  Still Acts is on stated-policy scenarios. Neither is a measurement of this claim.
- The literature read has 14 papers at full text (key sentences, not end to end) and 14 at
  abstract level; the scoop check is quick, with coverage passes not run.
