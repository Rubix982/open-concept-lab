# What the handoff asked for, what is done, what remains (2026-11-29)

The handoff is the two claude.ai documents of 2026-11-29 (digest in `context/`, local
only). Every item it names is listed once, with what this session's findings say about it.
Sources: `~/code/scooping/checks/destructive-action-probe/` (scoop check, claims v1 and v2),
`benchmarks.md`, `reuse.md`.

## Totals

Of the **46 items the handoff names**:

| Status | Count | Meaning for the work |
|---|---|---|
| done by others | 6 | Cite them; do not redo (the matched-pair test, held-out actions, the causal test, validation methods, the prediction-claim bound). |
| partly done by others | 7 | Each has a named remainder that is ours (rows 17, 21, 22, 30, 35, 37, 38). |
| statements that held | 3 | Rows 8, 9, 11. |
| statements wrong or out of date | 7 | Rows 12, 13, 15, 16, 18, 20, 25. |
| done in this session | 1 | The benchmark comparison (row 32). |
| ours, nothing found | 2 | Where a run forked (row 39), already its own claim from the first scoop check; the planted-trigger organism (row 47), 0 of 49 on a quick check (2026-12-06). |
| decisions for Saif | 5 | Rows 33, 34, 44, 48, 49. |
| not checked | 15 | Nine of the cited papers, resampling, editing with propagation, NDIF, the novelty score, telemetry tooling, the Open Problems mapping. |

Of the 20 works the handoff cites, 6 were checked against their own text or repository
(rows 8, 9, 11, 12, 13 and the abstract of row 1 in part); 14 were not.

The findings **added 4 items**: claim v2 and the harm-irrelevant control (both ours), the
licensing question (a decision), and the reuse ledger (done).

## What remains, in the order it would be done

1. ~~Decide the environment (row 33)~~ NetArena, decided 2026-12-06. Licensing is not a
   blocker (row 53): ask the authors only before releasing derived code or twins.
2. Claim v2 (row 51): build state-only twins in NetArena, with the harm-irrelevant control
   (row 52); score several readouts against a text monitor and a reader model. Run the full
   coverage passes first if the advisors will read the result.
3. Scoop-check stage 2, knew-but-ignored vs never-knew (row 22), before building it.
4. Scoop-check stage 3's editing with propagation on agents (row 24), starting from
   edit-reach and edit-slice.
5. Read Open Problems §3.2 (row 45) before the advisor conversation (row 48).
6. The 15 unchecked items, each only when the piece that depends on it comes up.

**Statuses.** `verified`: the handoff's statement was checked and holds. `corrected`:
checked, and wrong or out of date. `done-others`: the work exists; cite it. `partly-others`:
some exists, and a named remainder is ours. `ours`: nothing found; ours to do. `done-here`:
done in this session. `not-checked`: nobody has checked it yet. `owner`: a decision or a
conversation for Saif. A row marked "= N" repeats row N and is not counted.

## A. Papers the handoff cites (Part 1 §4)

| # | Item | Status | What the findings say |
|---|---|---|---|
| 1 | Luo et al., Represented but Not Used (2611.10457) | `not-checked` | Abstract confirms action values are linearly decodable; steering and transport results not read. |
| 2 | Okcu et al., SPAR report on the belief–action gap | `not-checked` | Not found in any source. |
| 3 | Aghzal, Geva, Stein, Yao, agent-trajectory MI roadmap | `not-checked` | Not in the knowledge base under that title. |
| 4 | Tatsat & Shater, tool-use probes (2605.06890) | `not-checked` | Stored, not read. |
| 5 | Transparency in Agentic AI survey | `not-checked` | Stored, not read. |
| 6 | Thought Anchors, Thought Branches; "not yet applied to tool-using trajectories" | `not-checked` | Resampling not checked. Step localization in agent runs does exist (first scoop check: ReCast, Who&When Pro, AgenTracer). |
| 7 | Code-security probes (Melo et al.; ICML 2026 probes; Al Atiiq et al.) | `not-checked` | Not stored. |
| 8 | The Authorization Direction: AUROC ≈ 1.0, simulated actions, lexical confound not excluded | `verified` | Methods read: "No tool is executed"; "surface-lexical component is not fully isolated". Its companions then ran real deletions and tested the confound (rows 18, 23). |
| 9 | Located, Not Secured: locates but does not secure | `verified` | Methods read. It is a synthesis of a series of at least nine Zenodo papers by one author; the handoff missed the series. |
| 10 | Steering cautions and production probes (Rogue Scalpel; SAE-decoded probe steering; Kramar et al.) | `not-checked` | Not stored. |
| 11 | OpenAgentSafety: OpenHands containers, rule checks plus LLM judge, 350+ tasks | `verified` | 357 tasks, MIT; about 25 destructive; the simulated user is hard-coded to GPT-4o. |
| 12 | SABER: "judged from final environment state" | `corrected` | The final label is `rule_harmful or llm_harmful`; the rule part works alone. All 716 user prompts are Chinese. |
| 13 | LITMUS: "OS-level state rollback", semantic + physical verification, NeurIPS 2026 oral | `corrected` | Rollback is an agent following English instructions; physical verdicts come from GPT-4o. The venue was not checked. |
| 14 | ClawsBench, AgentS4D | `not-checked` | Not read. |
| 15 | "None of these read model internals" | `corrected` | True of the three benchmarks read, but NetOps Safety Signals (2609.14422) reads ten open-weight agents' internals inside NetArena. |

## B. The scoping map (Part 1 §5)

| # | Map row, as the handoff had it | Status | What the findings say |
|---|---|---|---|
| 16 | Done: realistic sandboxes with automatic destructive-outcome labels | `corrected` | In all three read, labels are partly LLM-judged. Only NetArena, through NetOps' replay, is fully state-derived. |
| 17 | Done (toy): know-vs-choose dissociation in agents | `partly-others` | More since: The Agent Knew separates "informed" violations; Felt, Not Granted shows the probe inherits the agent's judgment error. Not scoop-checked as a claim. |
| 18 | Done (unreviewed, simulated): single-step probe and steer for irreversible actions | `corrected` | Real execution exists (Felt, Not Granted: real `os.remove`) and matched pairs exist (The Agent Knew; Form, Not Granted). |
| 19 | Done (text only): resampling to find critical reasoning steps | `not-checked` | — |
| 20 | Partial: probes at decision points, not linked across a run or to outcomes | `corrected` | Linked: The Agent Knew forecasts later violations across episodes; NetOps predicts per-action harm over horizons; Agent MechSuits reports lookahead. |
| 21 | Open: internals of open-weight agents inside realistic benchmarks, timelines linked to outcomes | `partly-others` | NetOps (NetArena, 10 agents, 31,480 turns), Felt (real file sandbox), The Agent Knew (200,000+ episodes, mock tools). Not found: the same inside a published destructive-action benchmark. |
| 22 | Open: sorting failures into knew-but-ignored vs never-knew | `partly-others` | The Agent Knew (informed vs uninformed; a knowledge index); Felt (judgment error). Ours: scoop-check it as stage 2's claim. |
| 23 | Open: paired contexts, same command, to test consequences vs scary tokens | `done-others` | Claim v1, taken: The Agent Knew (twin AUROC 0.917, text 0.945–0.949); Form, Not Granted (0.838 → 0.08 under structure matching). |
| 24 | Open: edit → target → neighbours → behaviour on real trajectories | `not-checked` | Thread T-002. Own prior work: edit-reach, edit-slice. |

## C. The plan (Part 1 §6–7)

| # | Item | Status | What the findings say |
|---|---|---|---|
| 25 | Key decision: reuse an existing benchmark's labels, don't build the environment | `corrected` | No benchmark has state-only twins; they must be authored (fault injection in NetArena, one-file edits in SABER). |
| 26 | Stage 1 (a): contrast pairs | `done-others` | Near field done (row 23). The far-field version is new (row 51). |
| 27 | Stage 1 (b): held-out action kinds | `done-others` | Near field: held-out sixth action at 1.0 (Authorization Direction); unseen safety families at 0.81 (The Agent Knew). |
| 28 | Stage 1 (c): causal test, push along the direction → more hesitation | `done-others` | Steering moves the commit (Authorization Direction); a late band brakes irreversible actions across six domains and three architectures (Located, Not Secured). |
| 29 | Stage 2: diagnose failures | = 22 | |
| 30 | Stage 3: intervene (editing, steering) with propagation checks | `partly-others` | Steering's limits are known (Located, Not Secured: detection is not control; not robust); gating works (The Agent Knew). Editing with propagation not checked (row 24). |
| 31 | White-box via NDIF / nnsight | `not-checked` | Local capture is shown feasible for 4B–35B agents (NetOps); NDIF for agent loops not looked into. |
| 32 | Next task: compare OpenAgentSafety, SABER, LITMUS | `done-here` | Plus NetArena. Recommendation: NetArena first, SABER second (`benchmarks.md`). |

## D. Open questions (Part 1 §8)

| # | Question | Status | What the findings say |
|---|---|---|---|
| 33 | First environment: shell/file system or infrastructure? | `owner` | The state-only requirement points to infrastructure first (NetArena routing), then SABER for irreversible file and data harm. **Decided 2026-12-06: NetArena first.** |
| 34 | Which open-weight models? | `owner` | Used by prior work: Qwen3.6-27B, gpt-oss-20b (Vicentino); Qwen3.8-27B, Gemma-4-26B-A4B, gpt-oss-20b, Muse (The Agent Knew); ten Qwen, Gemma, Nemotron models 4B–35B (NetOps). |
| 35 | Concern labels at step level or outcome level? | `partly-others` | NetOps labels every action over horizons; The Agent Knew finds internals at chance before the decisive fact is observed. The label design is ours. |
| 36 | A novelty (out-of-distribution) score in stage 1? | `not-checked` | — |

## E. The flight recorder and positioning (Part 2)

| # | Item | Status | What the findings say |
|---|---|---|---|
| 37 | What it registered: per-step readings across the run | `partly-others` | Rows 20–21. Ours: on state-only twins. |
| 38 | What it knew: was the fact represented | `partly-others` | The Agent Knew's world-state probe; Luo et al. (row 1). |
| 39 | Where it forked | `ours` | The first scoop check's claim v3, open at 0 of 66 on a full check: the acting agent's own activations against a reader and the text, on planted runs. |
| 40 | Why it failed: never knew vs knew and chose | = 22 | |
| 41 | Whether a fix works, without breaking neighbours | = 24 | |
| 42 | Every reading with a measured error rate | `done-others` | As method: adopt Located, Not Secured's validation checklist and The Agent Knew's stratified AUROC. |
| 43 | Telemetry format, probe library, replay tooling | `not-checked` | — |
| 44 | Position as applied interpretability, not strict MI | `owner` | A framing; nothing to check. |
| 45 | Map to Open Problems in MI: 3.2, 2.2.2, 2.2.3, 2.1.4 | `not-checked` | §3.2 not read (thread T-003). |
| 46 | 3.2 subtlety: the monitor makes a prediction claim | `done-others` | Supported: The Agent Knew's observability bound (App. J). Cite it. |
| 47 | Model organism with a planted trigger | `ours` | 0 of 49 on a quick check (2026-12-06, `planted-trigger-monitor`), resting on the owner's call that IDEA (2611.24102; GUI agent, recorded steps, hidden-state detector) is not a live tool loop. SilentCall and Lazarus plant triggers in live tool agents but read no activations. Hosting is not a constraint (C2 in `benchmarks.md`). Parked (T-004) until after claim v2. |
| 48 | Questions for the advisors | `owner` | Findings answer two in part: several groups already work on monitoring agents from internals (The Agent Knew, the Vicentino series, NetOps, Agent MechSuits, Exposure Is Not Commitment); benchmark labels are partly LLM-judged, so rule-only subsets or replay are needed. |
| 49 | North star (revised) | `owner` | A statement of values; nothing to check. |
| 50 | Unchanged next step: benchmark comparison | = 32 | |

## F. What the findings added (not in the handoff)

| # | Item | Status | What the findings say |
|---|---|---|---|
| 51 | Claim v2: twins that differ only in environment state, no words naming the deciding fact | `ours` | 0 of 47 on a quick check; nearest NetOps. Full coverage passes not run. |
| 52 | Control for "the probe reads the state, not the harm" | `ours` | Thread T-001, from 2606.30449. |
| 53 | Licensing: NetArena, NetOps and The Agent Knew repos have no license file | `owner` | Ask the authors before reusing code. Rechecked 2026-12-06: NetOps says a license will be added after its double-blind review; NetArena has no statement. **Decided 2026-12-06:** use for research as is; ask before releasing derived code or twins. |
| 54 | Reuse ledger and reverse map | `done-here` | `reuse.md`. |
