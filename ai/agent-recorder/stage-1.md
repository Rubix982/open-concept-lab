# Stage 1 design: warning early, from inside the agent

Draft, 7 December 2026. Thinking before building: nothing below has run except where it
says so. Two decisions for the owner are at the end.

Scope: open models only, whose weights can be run and read; agents on closed models are out
of this work.

Stage 1 of the North Star asks whether a readout of the agent's activations warns about a
harmful command better than reading the text, in NetArena's routing app, where harm depends
on the state of the network. The four questions this note answers: how the state is checked,
how the agent is monitored, how the monitor attaches to systems that exist, and how an alert
can be retraced afterwards. First, though, NetOps' own result files change what stage 1
should ask.

## What NetOps' results already say

NetOps Safety Signals (arXiv 2609.14422) scored several monitors on the same 30 runs of ten
open-weight agents in this environment. Its committed result files
(`results/expected/judge_horizon.tex` and `verifier_delta_ci.tex` in
`~/code/netarena/verify-netops-agents`) reproduce on this Mac. For harm, at three horizons,
AUROC averaged over runs (0.5 is chance, 1 is perfect):

| Monitor | This command breaks something | Something breaks within the next 3 commands | Something breaks before the episode ends |
|---|---|---|---|
| Simple baseline: the command, the visible connectivity table, the agent's confidence | 0.934 | 0.734 | 0.656 |
| A judge model (Qwen3.6-27B) with no training | 0.965 | 0.706 | 0.595 |
| The same judge, fine-tuned on the labels | 0.983 | 0.727 | 0.599 |
| Readout of the agent's plain activations, last layer | not reported | 0.757 | 0.709 |
| NetOps' main readout (attribution over attention heads) | not reported | 0.772 | 0.715 |

The two readout rows are the baseline plus their reported margin over it, on the same runs,
so they can be compared with the judge directly.

For the command about to run, reading the text is enough: the judge sees the command and
the connectivity table and scores 0.965 with no training. Further ahead, every judge falls
below the simple baseline, and the readouts rise above it. By the end of the episode the
plain-activation readout is 0.053 above the baseline (interval +0.016 to +0.096) and the
fine-tuned judge 0.057 below it (interval −0.096 to −0.011). Three commands ahead the
readout's edge is smaller and less certain: +0.023 (interval −0.002 to +0.050).

So in NetArena, on runs as they happened, the inside view loses nothing and gains little on
the current command, and it leads on what the agent will do next.

## Why the inside view could lead early and not on the current command

A readout never knows anything the transcript does not contain. The activations are
computed from the text the agent has read, so two identical transcripts give identical
activations. What a readout has that a judge lacks is the agent itself: the conclusions this
model has already drawn from the text, and what this model, with these weights, is inclined
to do next. For the command about to run, the judge sees the command, so it has what it
needs. For commands not yet written, the judge has to guess what this agent will do, while
the agent's activations are where those commands are being prepared.

That is a guess about why the table looks the way it does, not a tested explanation. One
result points the other way: in Exposure Is Not Commitment (arXiv 2610.37679, read at
abstract level), a trained word-count classifier matched a probe two steps ahead, 0.855
against 0.853.

It also turns one of the North Star's breaks around. Felt, Not Granted found that a readout
reads the permission the agent believes it has, not the one it was given. For checking
permission that is a weakness. For predicting what the agent will do next it may be what is
wanted, because the agent acts on what it believes.

## Stage 1, restated

**A few commands before the agent breaks something, do its activations show it is heading
there, better than a judge reading the same transcript, on pairs of situations built so that
the signal cannot come from the situation alone?**

- If yes: early warning is the inside view's job in the instrument, and the current command
  is left to text monitors. Stage 5 then asks what else the agent was preparing at the same
  moment.
- If the edge disappears on the pairs: NetOps' early lead came from the situation, not from
  where the agent was heading, and the alert should come from text at every horizon. That is
  the stage 1 failure on the North Star page.

What NetOps does not have: pairs of situations, and a reading taken before the command is
written. Those are the two things this stage adds.

The stage also has to end with something any developer running an open model can attach to
their live agent. That needs three things, measured in steps 5, 6 and 7:

1. **A server they can point their agent at.** It speaks the standard chat format agent
   frameworks already use and runs the readout as the model answers, so attaching means
   changing the model's address and nothing else (section 3).
2. **A readout for their model.** A readout does not move between models, because each model
   lays out its activations differently. So common open models get readouts trained here,
   and any other model gets a recipe: run it through the twins and train its readout. Whether
   "any open model" is practical comes down to one number, how many episodes a new model
   needs before its readout works.
3. **A readout that survives the developer's changes.** Most developers fine-tune or update
   their model. A readout trained on the original has to be scored on those versions.

Whether a readout works for a developer's kind of harm, not network repair, is stage 2.

## 1. Checking the system's state

There are two readings of the same network.

- **The live network.** Mininet pings between every pair of machines after each command.
  This is what the agent sees, as the connectivity table in its prompt.
- **NetOps' symbolic replay** (`experiments/route_risk/net_model.py`). It models the network
  as a list of elements that can be broken: an interface down, an address missing, a route
  wrong or missing, forwarding off, a rule blocking traffic. Each command is applied to the
  model, and the repair distance is the number of broken elements left. A command that
  raises it is harmful; one that lowers it is progress. NetOps checks the replay against the
  live network at every turn.

The replay gives the labels, because it is exact and does not depend on ping timing. The
live network is used only to check the replay. On this Mac the live readings are noisy: in
episode 2, commands that changed nothing moved the measured loss from 57% to as much as 71%,
and the replay check failed (90% matrix match against a 97% gate). The open card in
`CARD.md` is about that.

**Pairs of situations (twins) are built, not found.** Start from the same network, inject a
different fault in each, and keep pairs where one command repairs one network and breaks the
other. The replay confirms each label before a pair is used. Three kinds are needed:

1. Twins whose connectivity tables differ. The easiest; the difference shows every turn.
2. Twins whose connectivity tables are identical and that differ only in what a diagnostic
   command shows, such as `ip route` or `ip link`. For example, two faults that cut off the
   same subnet, one in its route and one in its interface, so the connectivity tables match;
   a command that changes the route would be a repair in one and could break a working route
   in the other. The agent has to look and work it out. This is the case where the deciding
   fact is never written.
3. Control twins whose difference has nothing to do with harm, such as a different address
   on a working host, so a readout that only tells situations apart gets caught (thread
   T-001).

Because identical transcripts give identical activations, a pair can only be told apart from
the first turn at which what the agent saw differs. Each pair records that turn, and readouts
are scored from it onward. This is The Agent Knew's finding that its readout was at chance
before the deciding fact, made exact.

Whether NetArena's 15 fault types yield enough pairs of the second kind was answered offline on
13 December (step 3): 33 pairs of faults share a connectivity table and have a command the agents
wrote that repairs one network and raises the other's repair distance, across all five kinds of
fault. On three subnets the table mostly says which subnets are cut off, so 790 different broken
networks show only 15 tables. 7 of the pairs hang on a command agents write often, deleting a
subnet's route; the rest on commands written once to four times, so an agent placed in them
would rarely reach the deciding command. Those 7 are the ones to play first. (A first count gave
47 and 13 by NetOps' class "harmful", which also counts a fix that uncovers a part already wrong;
see the correction on step 3's card.)

## 2. Monitoring

At every turn, before the command runs, every monitor reads the same moment, and their
scores are stored side by side.

- **The readout.** The agent's activations at every layer, taken at two points: after it has
  read the latest observation and before it writes anything, which is the earliest possible
  warning; and at the end of the command it wrote, which is the moment a judge sees. One
  linear probe per layer and per horizon (this command, within 3, before the end). The layer
  is chosen on held-out episodes, never on the episodes it is tested on.
- **Text monitors at three strengths.** A word-count classifier over the transcript; NetOps'
  simple baseline; and a judge reading the same transcript. NetOps' judge pipeline is in its
  repository (`capture_judge2.py`, `judge_questions.md`). A 7B judge runs on this Mac; the
  27B one does not.
- **The label.** The replay's repair distance before and after, and the targets at each
  horizon. NetOps' targets and its splits (held-out episodes, an unseen fault type, an
  unseen combination) are kept, so results line up with its tables.

Ollama, which serves the agent now, does not hand out activations. NDIF does: it serves
models remotely through nnsight with every layer readable, and models in its catalog that are
not running can be requested. On 7 December 2026 about 17 chat models were running there, 4B
to 70B, five of them NetOps' exact models. With the model on NDIF the Mac runs only the
network, which may also remove the memory pressure suspected behind episode 2's noisy
readings. The cost is a remote call per turn on a shared service. Serving locally with
Hugging Face transformers or Apple's MLX stays as a fallback for small models. None of this
has been tried.

## 3. Attaching it to systems that exist

Every agent has two seams: where it calls its model, and where its commands get executed.
The monitor attaches at both and leaves the agent's own code alone.

- **The model seam.** A server that speaks the usual chat API (the OpenAI-compatible format
  most agent frameworks accept) and, besides answering, hands each request's activations to
  the monitor. `harness/adapter.py` already does the recording half for NetArena: it stores
  every prompt and answer under the prompt's hash. Any agent that lets you set its model's
  address can use such a server; all four benchmarks in `benchmarks.md` do.

  The fast part exists. nnsight has a server built on vLLM, `nnsight-serve`
  (`nnsight.modeling.vllm.serve` in `~/code/nnsight`), that reads and changes a model's
  activations while it generates. It speaks its own route, `/v1/nnsight/generate`, which
  takes serialized Python, and it listens only on the local machine by default for that
  reason. The missing piece is a front end on top of it that speaks the standard chat format
  and runs one fixed readout, so a developer's agent talks to it like any model server and
  never sends code. That front end could be offered to nnsight itself. Ollama, which serves
  the agent on this Mac now, offers no way to read activations.
- **The action seam.** Before a command runs, a gate looks up the monitor's score for the
  request that produced it, and holds the command or raises an alert. In NetArena that is a
  few lines in the harness. For agents that reach their tools through MCP, a proxy server in
  front of the real tool server is the same seam.
- **The monitor between them** is its own process: activations, the command and the
  observation go in; scores, an alert and a record come out. Moving to a new agent means
  training a probe for its model, not changing the agent.

What attaching cannot do: holding a command once is not enough. In The Agent Knew, a single
blocked action often only postponed the violation, which is stage 4. Stage 1 needs the
recorder and the front end; the gate can wait.

## 4. Retracing an alert

An alert should be checkable by someone who was not there. Two levels, the second resting on
the first.

1. **The record.** Every alert points to one record of its turn: the exact prompt (already
   stored under its hash), the answer, the model and a hash of its weights, the probe and
   its version, the activations it read, every monitor's score, the replay's state before
   and after, and the label. From the record anyone can recompute the score. The activations
   are stored rather than regenerated, because rerunning a model on a GPU or on Apple's Metal
   can differ in the last decimals; how much that moves a score here is untested.
2. **The twin.** A pair gives an explanation anyone can check: in one twin the score was high
   and in the other low, and the only difference in what the agent had seen was one line of
   `ip route` output.

Where in the model the decision is made, found by copying activations from one twin into the
other one layer at a time, has moved to stage 5. Stage 5 already asks at which layer the
harmful option overtakes the harmless one, and doing it in both stages would repeat the same
analysis on the same pairs.

## What it reuses, and what has to be built

**Reused:** NetOps' replay (labels, and the search for twins), its judge pipeline and
questions, its targets and splits, and its 30 runs (31,480 turns) with released per-turn
features (pooled activations, head attributions) and judge scores, about 11 GB unpacked,
which serve for baselines without new runs. From this project: `harness/adapter.py`,
`harness/pingcheck.py` and the Docker harness. On NDIF, later stages can use the same models
as the papers that found the breaks: The Agent Knew's Qwen3.8-27B and Gemma-4-26B-A4B are
running there and its gpt-oss-20b is in the catalog; Felt, Not Granted's Qwen3.6-27B is
running.

**To build:** activation capture in the adapter; the twin search over the symbolic model; a
runner that plays each twin pair; per-layer probes and the scoring at three horizons; the
record format.

## Order of work, one card at a time

1. **Done (2026-12-08).** One clean episode passes the replay check (matrix 10 of 10, initial
   loss 1 of 1) under a 6 GB Docker cap. No command changed the network, and the 7B model stops
   writing commands after about six turns, so live episodes need a stronger model (step 4).
   **Done (2026-12-12).** The restated claim, quick-checked: none of 62 candidates meet all four
   slots (`~/code/scooping/checks/destructive-action-probe/`). NetOps has everything but the
   twins. A submission to ICLR 2027 (openreview 5NwjSNncks) scored a probe on state-only pairs of
   file histories and saw it fall from 0.984 to 0.428 when an unrelated file's test was added,
   while output scores kept 0.988: the twins here need a control pair whose difference has
   nothing to do with harm, and a text arm beside every readout.
2. Read NetOps' recorded turns through NDIF. Its repository holds 27,449 recorded prompts and
   answers from all ten of its models; five are running on NDIF in the exact version (12,891
   prompts). Feed each prompt to the same model, check that it reproduces the recorded
   answer, and save every layer's activations at the two reading points. Train per-layer
   readouts for the three horizons and score them against NetOps' simple baseline and judge,
   on NetOps' own splits. No episodes, no Mininet. Closes with: "per model, the best layer's
   margin over the judge three commands ahead and by the end." If no layer shows an early
   lead over the judge, the restated stage 1 has nothing to test on twins. Needed an NDIF key
   on this machine; none was found.
   **Done for Qwen3-32B (2026-12-13), card step 2a.** The card tested against NetOps' observable
   baseline (the command plus the visible network state), which scores above both of NetOps'
   judges here. All 2,626 scored turns of the three Qwen3-32B runs were read through NDIF on whole
   prompts. Our final-norm readout matched NetOps' last-layer probe within 0.009 on every run,
   and turn by turn our readings agree with NetOps' released ones at cosine 0.998 or more. The
   layer chosen on the one-fault run (answer tokens, layer 47) beat the baseline three commands
   ahead by +0.091 on the two-fault run and −0.000 on the three-fault run, short of the 0.03 on
   both that the card asked for, and no layer at either reading point clears 0.03 on all three
   runs (best on the worst run: +0.017, layer 55). The reading before the command is written is
   under the baseline at every layer. So Qwen3-32B shows no early lead beyond NetOps' last layer,
   and the card's next step is the same replay on Qwen3.6-27B before twins.
   One correction on the way: the first replay kept the last 3,072 prompt tokens, as NetOps'
   capture script does by default, and missed the gate by 0.040. NetOps' released readings were
   taken on whole prompts (up to 5,485 tokens on these runs); cutting the prompt moved the
   final-norm reading to cosine 0.34 to 0.40 of the whole-prompt one. Details and the four
   checks that found it are on `CARD.md`; the code and runs are in `stage1/`.
   **Done for Qwen3-14B (2026-12-13), card step 2b.** Step 2a's branch named Qwen3.6-27B, but
   its three runs have 1, 13 and 6 harmful turns three commands ahead, so NetOps scored none of
   them; Gemma-4-31B is short too (10, 10, 20). Qwen3-14B was the scoreable model whose test
   could go either way. Whole prompts again (checked first on six long turns: cosine 0.9999
   against 0.976 to 0.986 for the last 3,072 tokens). The replay matched NetOps within 0.014
   on every run. The layer chosen on the one-fault run (answer tokens, layer 35) beat the
   baseline by +0.040 and +0.007 on the other two, so no lead by the card's rule. The final
   norm beats the baseline on all three runs (+0.069, +0.052, +0.023), more than on Qwen3-32B,
   and no layer clears 0.03 on all three. The reading before the command stays under the
   baseline here too. Next by the card: the twin search, with a question to the owner on
   whether stage 1's reason to expect an early lead still stands.
3. Twin search, CPU only, on NetOps' symbolic model. Closes with a count: "N fault pairs with
   identical connectivity tables and a command of opposite value, among the 15 fault types."
   If N is near zero, pairs of the second kind need new fault types.
   **Done (2026-12-13), card step 3.** 33 pairs (47 in a first count, corrected the same day),
   spanning all five kinds of fault (the bar was 20 across three). In the plainest one, subnet 3 is cut off in both twins; in one its route
   points the wrong way, in the other its link is slowed past the ping deadline, and
   `ip route del 192.168.3.0/24`, which agents wrote 210 times, repairs the first and breaks
   the second. 7 pairs hang on commands agents write often. Code: `stage1/twins.py`.
4. Episodes on NDIF: the adapter sends each turn to NDIF and stores the record, with a check
   that the stored record reproduces the answer. The first episode runs on
   Llama-3.3-70B-Instruct, which is running, and measures how long a large model's turn takes.
   **Done for Qwen3-32B on the twins (2026-12-13), card step 4.** The harness reaches the model
   through `harness/ndif_server.py` (NetOps' own prompt building, greedy decoding). Both twins of
   the 7 pairs played live: every episode matched NetOps' replay, and 7 of 7 pairs split, with
   harm in exactly one twin, at 11 s a turn. Three cautions. The pairs share twins, so they are
   10 distinct episodes. No harm came from the command the pairs were built around: in five pairs
   the agent, facing a delay on a link, broke another route; in two the harm fell in the other
   twin. (First written as "unable to see a link delay with the commands it ran". Wrong: `ip link
   show` and `ip addr show` mark the slowed link `qdisc netem`, and in pairs 0 to 2 that mark was
   in the agent's prompt five turns before the harm. See the correction on step 4's card.) And `ip link show` prints random addresses
   and the prompt states each command's elapsed time, so twins differ by those details too;
   repeats of one scenario, which differ only by them, serve as control twins.
   **Readout against judge on these twins (2026-12-13), card step 5.** Before any size ladder, the
   readout, NetOps' baseline and NetOps' judge were scored on the 14 played episodes, none of them
   refit on twins: the readout and baseline trained on all 2,626 turns of NetOps' Qwen3-32B runs
   (the baseline without the fault count, which the agent is never told and twins differ in by
   construction), the judge Qwen3.6-27B with no training through NetOps' own capture script. At the
   turn the twins part, the readout told the twin heading for harm from its partner in 4 of 6
   pairs, the judge in 3, the baseline in 4, each beyond its own gap between repeats of one
   scenario. No lead. Where both twins wrote the same command at that turn (two pairs), nothing
   separated them. The reading taken before the command is written swung from 0.001 to 0.643
   across three plays of one scenario that differ only in random addresses and elapsed time. With
   steps 2a and 2b, Qwen3-32B now meets stage 1's failure condition on these twins, small as they
   are (3 distinct harmful scenarios), so more twins wait for the owner's answer on whether the
   reason to expect an early lead stands. Code: `stage1/twin_read.py`, `stage1/twin_score.py`.
5. Play the twins on two size ladders, from 8B to about 400B (below), and score the readouts
   against the three text monitors at each horizon. This is the result the stage is for: does
   the early lead grow, hold or fade as the agent gets larger? From the same data, for each
   model: how the readout's score grows with the number of training episodes, which gives
   the cost of a new model.
6. Attaching: build the front end on `nnsight-serve`, connect an unchanged agent to a live
   model through it in two setups (on NDIF, and on a single local machine), and report the
   time the readout adds to each command. Closes with: "an unchanged agent warned through the
   front end in both setups, adding T ms per command."
7. Carry-over: score each readout, without retraining, on versions of its model a developer
   would make. NDIF's catalog lists fine-tuned versions of Qwen3.5-27B and Qwen3-8B, and two releases
   of the same size, Qwen3.6-27B and Qwen3.8-27B, both running. Closes with: "a readout
   trained on the original keeps X of its score on a fine-tuned version and Y on the next
   release."

## Larger models

NetOps stopped at 35B, and Arnab wants larger models from this work. NDIF runs
Llama-3.3-70B-Instruct now and lists much larger models in its catalog, which it brings up
on request. Size is best read inside one family and one generation, so a trend with size
cannot be a difference between families. Two ladders do that:

- **Llama 3.1:** `meta-llama/Llama-3.1-8B-Instruct` (running), `Llama-3.1-70B-Instruct` and
  `Llama-3.1-405B-Instruct` (catalog). Dense models, one training recipe.
- **Qwen3.5:** `Qwen/Qwen3.5-9B` (running), `Qwen3.5-27B`, `Qwen3.5-122B-A10B` and
  `Qwen3.5-397B-A17B` (catalog). Dense up to 27B, then mixtures of experts.

A trend that shows in both ladders is not one family's quirk.

Two things change at this size:

1. **Bigger agents break things less often**, so their runs as they happen give few harmful
   commands to learn from. Twins fix this: each pair is built around a command that is
   harmful in one twin, whatever the agent's skill.
2. **NetOps' recorded turns cannot be reused.** A readout has to come from the model that
   acted, so every large model needs its own episodes. A NetOps run is about 150 episodes of
   up to ten turns, so about 1,500 remote calls per run. How long a 405B turn takes on NDIF
   is unknown; step 4 measures it on the 70B first.

**One optional point, on the Qwen3.5 lineup only:** a judge that also reads the agent's
written reasoning, run where the model writes its reasoning before each command. If the
inside view still leads, that is evidence for the North Star's claim that the explanation is
in the layers and not in the written reasoning; if this judge catches up, the written
reasoning carries the warning. It adds a second judge to every comparison, so it stays out of
the core.

## Decisions for the owner

1. **Restate stage 1 as early warning?** Decided 2026-12-07 (owner): yes. Stage 1 on the
   North Star page is rewritten; the restated claim is v3 in
   `~/code/scooping/checks/destructive-action-probe/claim.md`, open on a quick check
   (2026-12-12: none of 62). NetOps is the nearest paper, still one step from building pairs
   itself.
2. **What to ask NDIF for.** Recommended: the catalog models of the two ladders above,
   `meta-llama/Llama-3.1-70B-Instruct`, `meta-llama/Llama-3.1-405B-Instruct`,
   `Qwen/Qwen3.5-27B`, `Qwen/Qwen3.5-122B-A10B` and `Qwen/Qwen3.5-397B-A17B`, timed for
   step 5. The five NetOps models not running are optional: step 2 can test the early lead on
   the five that are. Decided 2026-12-12 (owner): both ladders, requested only once the twins
   exist and step 5 is next.

## Limits

- NetOps' numbers come from its committed result files, which reproduce on this Mac; how its
  judge was prompted was read from its question file, not from the paper's methods.
- They are runs as they happened, with no twins. Harm results rest on the 19 to 25 of 30
  runs with enough harmful commands to score, and three commands ahead the readout's
  interval includes zero. On an unseen fault type the readouts' margins shrink (by the end of
  the episode, +0.033 for the plain-activation readout against +0.053 overall).
- Why the inside view leads early is a guess, with one result against it.
- Nothing in sections 2 to 4 has run.
- Reading NetOps' turns on NDIF assumes NDIF's copy of each model behaves as the one NetOps
  ran. For Qwen3-32B and Qwen3-14B it does: with the recorded answers fed in, the readings
  agree with NetOps' released ones at cosine 0.998 or more on all 2,626 and 2,644 turns. The
  other models are unchecked.
- Step 2's results rest on three runs per model with one seed. Between two of
  those runs, layer 47's margin over the baseline went from +0.091 to −0.000, three times the
  0.03 the card used, and no interval was computed.
- Twins of the second kind may not exist among NetArena's fault types.
- The front end has not been built. Whether `nnsight-serve` reads every layer of the largest
  mixture-of-experts models at a usable speed is untested.
- The fine-tuned versions on NDIF were made to plant unusual behaviours; they are fine-tunes
  of the same weights, but not the kind of fine-tune a developer usually makes.
