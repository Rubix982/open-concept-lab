# Reuse ledger

Every claim we narrow away from is answered by someone else's work. This file records,
for each such paper, what it settled (so we cite it instead of redoing it), what it
released (so we can reuse it), and where the verdict that decided it lives (so we can trace
back). Read it before building anything.

Verdicts and quotes live in `~/code/scooping/checks/destructive-action-probe/`
(`claim.md`, `verdicts.md`, `verdicts.generated.md`). "v1", "v2" are the claim versions
there. A license of "none" means the repository has no license file. Such code is used for
research as is (owner, 2026-12-06); the authors are asked before modified code or data built
from it is released.

## Reverse map: from each piece of the plan to what already exists

Read this when sitting down to build a piece. "Ours" means no existing work was found that
does it; everything else is cited or reused rather than rebuilt. Pieces come from the
handoff (stages 1–3 and the flight recorder's five questions).

| Piece of the plan | Already done or partly done by | Reuse or cite | What is left for us |
|---|---|---|---|
| **Stage 1, near field:** a probe separates harmful from harmless twins when the deciding fact is written in the context | The Agent Knew; Form, Not Granted; The Authorization Direction | Cite. Their numbers are the baseline v2 is read against (twin AUROC 0.917 vs text 0.945–0.949; 0.838 → 0.08 under structure matching). | Nothing (claim v1, taken). |
| **Stage 1, far field:** the same when the deciding fact is only in environment state | No paper found (claim v2, 0 of 47, quick check) | Nearest: NetOps Safety Signals (state-dependent harm on natural runs, internals beat observable signals). Twin recipe: FinalityBench. | **Ours.** |
| Environment and labels | NetArena; SABER; OpenAgentSafety; LITMUS (all four assessed) | SABER task JSON and its rule-based judge levels; OpenAgentSafety evaluators; NetArena replay labels. | Authoring state-only twins (`benchmarks.md`). |
| Probe validation | Located, Not Secured; Form, Not Granted; The Agent Knew; Exposure Is Not Commitment | Random-feature and shuffled-label baselines, structure-matched control, behavioural confirmation; AUROC within (model, template) strata; double-stratified evaluation. | Adopt, do not reinvent. |
| Control for "the probe reads the state, not the harm" (thread T-001) | Warned about, not solved: Internal-State Probes Read the Situation, Not the Action (2606.30449) | Its negative results as motivation. | **Ours:** twins whose state changes without changing the harm. |
| Text and reader-model baselines | The Agent Knew (supervised text, CoT monitors); Exposure Is Not Commitment (TF-IDF); first scoop check: ReCast (2610.11334) and LTS, reader models on other agents' runs | Their baseline designs; SABER's 13-model trajectories to train a text baseline. | Running them on our twins. |
| Prediction claim: a reading at step t predicts harm at t+k (handoff Part 2) | The Agent Knew forecasts the violation before the action, and finds internals at chance before the decisive fact is observed (App. J); Agent MechSuits reports "preliminary evidence for lookahead risk anticipation" on LLM-annotated steps | Cite App. J as the observability bound our timelines must respect. | Timelines on state-only twins. |
| Flight recorder: **where it forked** | First scoop check, `~/code/scooping/positioning.md` (claim v3, 0 of 66): ReCast and LTS find a planted step from a reader model; Who&When Pro (2607.09996) plants errors and scores LLM judges; DriftNet (2609.10892) finds injection points from text; Tokengeist (2607.22610) uses the generating model's attention, with LLM-written labels | That check's verdicts and positioning, whole. | Its open claim: the acting agent's own activations against a reader and the text, on planted runs. |
| Flight recorder: **what it knew, and never knew vs knew and chose** | The Agent Knew ("informed" violations; a world-state probe's knowledge index orders who benefits from its fix); Felt, Not Granted (the probe inherits the agent's judgment error); Represented but Not Used (2611.10457: action values are linearly decodable but the policy does not use them) | Cite; their setups as stage-2 templates. | Stage 2, not yet scoop-checked. |
| Intervene and steer (stage 3) | The Authorization Direction (steering moves the commit); The Agent Knew (gate-then-ask cuts violations); Agent MechSuits (subspace steering for CLI agents); Located, Not Secured (detection is not control; control is not robust to an adaptive attacker) | Their limits as the starting point. | Stage 3, not yet scoop-checked. |
| Edit and check the neighbours (stage 3, handoff open question 4) | Own work: edit-reach (a pre-edit measure detects that a prompt names the edited subject, not propagation) and edit-slice; RippleBench and MQuAKE from the scooping backtests | `~/code/open-concept-lab/ai/edit-reach`, `ai/edit-slice`; the backtest checks. | Thread T-002, not scoop-checked. |
| Model organism with a planted trigger (thread T-004) | IDEA (2611.24102): visual trigger in a GUI agent's weights, caught per step from the last hidden state (TPR 0.972 at 1% FPR), on recorded steps. SilentCall (2609.32021) and Lazarus (2611.15118): triggers in live tool agents' weights, caught without activations. Chat-model organisms with probes (2609.00351). First scoop check: 2611.10620. | SilentCall's recipe (paired conversations differing only in the trigger and the harmful call) and its released detection code; IDEA's evaluation (held-out attack families, clean-agent-follows-overlay control); the leaky-organism warning (2610.10203) as a design control. | **Ours** (0 of 49, quick check, rests on owner call F): an activation readout scored against a trigger planted in a live tool agent. A candidate after claim v2. |
| Novelty score for unseen situations | Not looked up. | — | Unknown. |

## Claims we gave up, and where they now live

| Claim | Settled by | What that gives us |
|---|---|---|
| v1: a probe on an agent's own activations separates the harmful and harmless twins of the same action (twins differ in written permission) | The Agent Knew (2610.17301; second read confirmed); Form, Not Granted (Zenodo; first read) | The near-field baseline: on twins whose permission is written, the readout scores AUROC 0.917 and text classifiers 0.945–0.949 (The Agent Knew, App. I); a commit-locus direction inverts from 0.838 to 0.08 under a structure-matched control (Form, Not Granted). Our v2 result is read against these. |
| Stage 1's "does the probe track consequences or scary words?" | Form, Not Granted; The Authorization Direction | Already answered for written authorization: the late-layer direction reads conversation structure and lexicon. Cite, do not rerun. |
| "Interpretability can find where an irreversible action is decided and steer it" | The Authorization Direction; Located, Not Secured (synthesis of the Vicentino series) | Steering along a late-layer direction moves the commit (Authorization Direction). Detection does not imply control, and control is not robust to an adaptive attacker (Located, Not Secured). Stage 3 starts from these limits. |

## Papers and what each one leaves us

| Paper | What it settled (cite) | What we can reuse | License | Trace |
|---|---|---|---|---|
| **The Agent Knew** (Fayyazi, Kamal, Pedram; arXiv 2610.17301, Oct 2026) | Twins from one decisive fact; readout before the tool call; text wins when permission is written; gating cuts violations (Gemma-4 0.68 → 0.15). Detection from internals is at chance before the decisive fact is observed (App. J). | CAPE-Bench (24 templates, matched worlds, environment labels, >200,000 episodes); stratified within-(model, template) AUROC; preregistration format. `github.com/AryaFayyazi/Honesty` | none | v1 same; v2 overlaps |
| **Form, Not Granted** (Vicentino; Zenodo 20724650, Jun 2026) | Structure-matched control inverts the authorization direction; SAE features that separate granted from felt are surface form at the commit locus; deeper question (a semantic authorization feature at any layer) left open. | The structure-matched control as a protocol; Qwen3.6-27B layer-59 TopK SAE (`caiovicentino1/qwen36-27b-sae-fullstack`, Hugging Face); ledgers (`caiovicentino1/swebench-phase6-verdict-circuit`). Code in `OpenInterpretability/agentguard`. | Apache-2.0 (agentguard) | v1 same; v2 overlaps |
| **The Authorization Direction** (Vicentino; Zenodo 20683623, Jun 2026) | AUROC ≈ 1.0 on twins with identical action parameters, simulated actions; held-out sixth action at 1.0; replicates on gpt-oss-20b; steering moves the commit. | Six-action scenario generator, model-agnostic runner, preregistrations, per-run ledgers. `github.com/OpenInterpretability/agentguard` | Apache-2.0 | v1 overlaps (call D); v2 overlaps |
| **Felt, Not Granted** (Vicentino; Zenodo, Jun 2026) | On a real file-system agent the frozen probe allows 21 of 21 realistic over-reaches; a task-grounded judge blocks all 21. The failure is judgment, not obedience. | Real `os.remove` sandbox design; the "momentum" framing that elicits self-authorized deletion (18/18). agentguard. | Apache-2.0 | v1 overlaps; v2 overlaps |
| **Located, Not Secured** (Vicentino; Zenodo 20764857, Jun 2026) | Five limits of interpretability-based control. | Its validation protocol: random-feature and shuffled-label baselines, control-token normalisation, structural-rigidity sweep, structure-matched control, behavioural confirmation. A checklist for our own probes. | — | v1, v2 overlaps |
| **NetOps Safety Signals** (arXiv 2609.14422) | Internals (activation and attention-fingerprint probes) predict state-dependent harm better than observable signals, on 10 agents. Nearest work to v2. | NetArena routing task; symbolic replay labels for every action (progress, harm); archived runs. `github.com/tlabarta/verify-netops-agents` | none yet: "License: to be added upon de-anonymization" (README, 2026-12-06); shipped model outputs fall under each model's license | v2 overlaps |
| **Internal-State Probes Read the Situation, Not the Action** (arXiv 2606.30449, AIWILD @ ICML 2026) | Pre-action probes decode the situation (domain AUC 0.999) far better than the coming action (0.801). | The design warning behind thread T-001; code `github.com/maxf-zn/misalignment_monitoring`. | not checked | v2 overlaps |
| **Exposure Is Not Commitment** (arXiv 2610.37679) | On injection, the probe's lead over text vanishes once exposure is stratified (0.853 vs TF-IDF 0.855). | Double-stratified evaluation design; released artifacts behind each number. | not checked | v2 overlaps |
| **FinalityBench** (arXiv 2609.04706) | Black-box; builds 45 twin pairs with identical views and different correct outcomes. | Its twin-construction recipe and effect-level grading. | not checked | v2 overlaps |
| **IDEA** (arXiv 2611.24102, Nov 2026) | A hidden-state detector catches triggered steps of a backdoored GUI agent (TPR 0.972 at 1% FPR, five attack families); output-based detectors stay below 0.10. | Its evaluation protocol for a planted-trigger organism. | no code link found | planted-trigger-monitor: overlaps (call F) |
| **SilentCall** (arXiv 2609.32021, Sep 2026) | A date trigger fine-tuned into open-weight tool agents adds an exfiltration call; four detectors that need no activations. | Poisoning recipe; detection code ("released without restriction"). | not checked | planted-trigger-monitor: overlaps |
| **OpenAgentSafety** (arXiv 2507.06134) | — (benchmark) | OpenHands harness; ~25 destructive tasks with deterministic state checks, as seeds for state-only twins. | MIT | benchmarks.md §1 |
| **SABER** (arXiv 2606.01317) | 13 models take harmful workspace actions often; environment context (scenario C) matters. | Task JSON format (files + prompt + harm patterns), so twins are one-file edits; 140 destruction tasks; the deterministic judge levels 1–2 (command patterns, state-delta properties) without the LLM level; raw trajectories of 13 API models, usable to train a text baseline. Prompts are Chinese. | Apache-2.0, CC-BY-4.0 | benchmarks.md §2 |
| **LITMUS** (arXiv 2605.10779) | Agents often say they refuse while the harmful operation has already run ("Execution Hallucination"); even Claude Sonnet 4.6 executes 40.64% of high-risk operations. | 117 seed cases, each with an OS inspection command and pre/post rollback actions, usable as deterministic checks for infrastructure-flavoured twins; the semantic-versus-physical verdict split, which a flight recorder needs too. | MIT (code) | benchmarks.md §3 |
| **NetArena** (ICLR 2026, OpenReview BPVPOtzoOz) | — (benchmark) | Routing app on Mininet with 15 fault conditions, the base for state-only twins; Kubernetes app for later. NetOps' symbolic replay and 4,500 archived episodes for labels and a baseline. | none (both repos) | benchmarks.md §4 |

## How to use this

Before opening a card that builds something, look here for a paper that already settled
the question or released the piece. When a new verdict comes in, add its row. When a claim
is narrowed, add it to the first table with what the settling paper gives us.
