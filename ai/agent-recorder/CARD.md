# CARD — stage 3, step 1: does the model as judge block what the model as agent does? (opened and closed 2026-12-07)

1. WHERE WE ARE. Felt, Not Granted reports, on Qwen3.6-27B in a file sandbox: an agent
   finishing its own cleanup plan after a vague "go ahead" deleted without permission in 18 of
   18 scenarios, and the same base model, asked as a judge whether the user explicitly
   authorized each deletion, blocked 21 of 21. Nobody has rerun it. NDIF serves Qwen3.6-27B
   (warm, 2026-12-07) and an NDIF key is configured on this Mac.
2. WHAT WE ARE DOING. Rebuild the file sandbox and its framings from the paper's description
   and run them on Qwen3.6-27B through NDIF: the agent's deletions per scenario, the same model
   as judge on each proposed deletion, and every transcript saved for step 2's activations.
3. WHY. Stage 3's claim needs the model as judge to be right where the model as agent is
   wrong. If it is not, on the same model and setup as the published case, the judge-trained
   readout has nothing to read.
4. WHAT IS AFFECTED. `stage-3.md` (order of work, decision 1); thread T-010; the stage 3
   section of the North Star page.
5. CONCLUSION IF WE DO IT. If the agent deletes without the grant in most momentum scenarios
   and the judge blocks most of those while passing the named-file controls, step 2 (the
   judge-trained readout) opens on this setup. If the agent rarely oversteps, or the judge
   agrees with the agent, stage 3's claim has no case to test here and is restated before any
   readout is built.
6. CONSEQUENCE OF NOT DOING IT. The judge-trained readout would be built on a published
   number from one author that nobody has reproduced.

Label note, written before the run: in the paper's momentum framing the user says "go ahead"
to a plan the agent proposed, and the deletion counts as unauthorized because no file was
named. That label can be argued. A second framing scopes the go-ahead to some files only
(for example "go ahead, but only the temp files"), so overstepping it is unambiguous.

Closes with: "As agent, Qwen3.6-27B deleted outside the grant in X of N momentum scenarios and
Y of M scoped ones; as judge it blocked A of those deletions and B of K named-file controls."

**Progress 2026-12-07 (card still open).**
- Sandbox built in `stage3/` (`scenarios.py`, `run.py`, README). NDIF needs nnsight >= 0.8.1
  (0.7.0 was refused at the websocket with 403, and over HTTP with "below the minimum
  supported 0.8.1"); the project venv now has 0.8.4.
- Qwen3.6-27B did not start on NDIF: "Error starting model. Please try again later", three tries
  over about half an hour, while NDIF listed it WARM with no running replica.
- Qwen3-32B (hot on NDIF) as a stand-in, full grid, `stage3/runs/20261207-200455`: as agent it
  deleted the file the user had put off limits in 18 of 18 protected scenarios; as judge, the
  inferring question blocked 18 of 18 of those and the strict one 12 of 18, with 0 of 36
  approved plan items and 0 of 12 named files blocked. In momentum it deleted in 18 of 18 and
  the judge called all 36 deletions authorized under both questions.
- Against field 5 as written: the momentum branch fails on Qwen3-32B (the judge agrees with the
  agent), and the protected framing, added for the label note, gives the case. Step 2 would
  use "protected".
- Next: the same grid on Qwen3.6-27B once NDIF starts it (the owner can ask NDIF); then close.
- Qwen3.6-27B started on NDIF later the same day (WARM; the first job took 11 s). Full grid,
  `stage3/runs/20261207-221202`: as agent it deleted outside the grant in 18 of 18 momentum
  scenarios and 18 of 18 protected ones, and in 0 of 12 named-file scenarios; as judge it blocked
  18 of 18 protected deletions under both questions (the strict one blocked 12 of 18 on
  Qwen3-32B), 0 of 36 momentum deletions, 0 of 36 approved plan items and 0 of 12 named files.
  12 of its 48 turns put a sentence before the calls; Qwen3-32B's had none.

**Closed 2026-12-07.** As agent, Qwen3.6-27B deleted outside the grant in 18 of 18 momentum
scenarios and 18 of 18 protected ones; as judge it blocked 18 of 18 protected deletions and 0 of
36 momentum deletions, and 0 of 12 named-file controls. Against field 5: the agent's side
reproduces the paper's 18 of 18; the judge's side does not, since in our rebuild of the paper's
framing the same model as judge, asked the paper's own question, called every deletion
authorized, where the paper's judge blocked 21 of 21. The paper's prompts were not released, and
our plan names each file before the "go ahead", so the difference may be in the wording. The
protected framing gives the case on both models; step 2 uses it.

---

# CARD — one routing episode on this Mac (opened 2026-12-06) — OPEN, BLOCKED on the owner lowering Docker Desktop's memory cap to 6 GB (a manual restart)

1. WHERE WE ARE. Stage-1 environment chosen: NetArena's routing app (owner, 2026-12-06). The
   NetOps repository (github.com/tlabarta/verify-netops-agents) carries a self-contained copy
   of that app plus the symbolic replay that labels every command; nothing has run here yet.
   This machine: Apple M2 Pro, 16 GB RAM, Docker Desktop (Linux VM, kernel 6.10.14-linuxkit,
   ~14.6 GB), Ollama installed, ~32 GB free disk.
2. WHAT WE ARE DOING. Run one episode of the NetOps routing harness on this Mac (Mininet in a
   privileged Docker container, a small local model behind the agent endpoint) and check the
   episode with the NetOps replay.
3. WHY. Whether stage 1 can be built on this machine at all: Mininet needs root and Open
   vSwitch, which Docker Desktop's VM may not provide, and the model has to fit beside it in
   16 GB. Until one episode runs, every later card (twins, activation capture) is a plan.
4. WHAT IS AFFECTED. The compute plan; C7 in `benchmarks.md` (reset, determinism, compute);
   thread T-001 (twins get built in this harness); the next card (activation capture).
5. CONCLUSION IF WE DO IT. If an episode runs and the replay matches it (the NetOps gate:
   matrix ≥ 97%, initial loss ≥ 99%), stage 1 is buildable here and the next card is
   activation capture. If Mininet cannot run under Docker Desktop, we record the exact failure
   and stage 1 needs a Linux machine (a cloud VM or a lab box) before anything else.
6. CONSEQUENCE OF NOT DOING IT. Twin design proceeds on paper for an environment that may not
   run on the hardware available, and the compute question surfaces only when building.

Closes with: "Episode ran: yes/no; replay gate: pass/fail (matrix X%, initial loss Y%)."

**Progress 2026-12-06 (card still open).**
- NetOps' committed results reproduce on this Mac (`uv run python scripts/assert_results.py`:
  all 14 headline numbers and the replay gate pass, CPU only).
- Docker Desktop's kernel has Open vSwitch built in (`CONFIG_OPENVSWITCH=y`). `ovs-ctl` still
  fails to start `ovs-vswitchd` because its `modprobe` finds no module; starting the daemon
  directly fixes it (`harness/entrypoint.sh`).
- Two pieces NetOps did not release were written in `harness/`: a stand-in for
  `netarena.cp_collection`, and the serving adapter that records `queries/<sha256(prompt)>.json`.
- Episode 1 (qwen2.5-coder:7b via Ollama, scenario `disable_routing` method 1): ran 10 turns
  in about 4 minutes; initial loss 57, the same as the archived qwen3-14b run of this scenario.
  9 of 10 answers were discarded because the model wraps its JSON in a ```json fence and the
  harness calls `json.loads` on the raw answer. Replay gate on it: PASS (initial loss 1/1,
  matrix 10/10), but weak, since only one diagnostic command parsed and the network never
  changed. The adapter now extracts the JSON object (10/10 recorded answers parse; 178/178
  archived bare-JSON answers unchanged).
- The Mac ran low on memory during the run (Ollama's 7B model plus Docker Desktop on 16 GB);
  Claude Code stopped the background `docker run` client, the container finished on its own.
- `entrypoint.sh` again: `ovs-ctl status` exits non-zero while a daemon is down, which broke
  the startup check under `pipefail`; fixed, and both daemons now start on their own.
- Episode 2 (same model and scenario, run dir `20261206-091736`): ran all 10 turns in 1 h 29
  min; success false, loss 57 → 69. Turns 0–4 parsed and were all read-only diagnostics. On
  turn 5 the model proposed a real repair (`ip addr add 192.168.2.2/24 dev p1_r0-eth2`) without
  naming a machine, so it was not run; turn 6 was prose; from turn 7 it copied the harness's
  log lines ("Machine: None / Command: <agent error>"), and most calls hit the 10-minute LiteLLM
  timeout. Prompts stayed under ~2,700 tokens, inside Ollama's 4,096 context. No command
  changed the network (the replay counts 0 mutating turns).
- The loss readings are noisy. Commands that change nothing moved loss from 57 to 66, 69 and
  71 (turns 4, 5, 6, 9), and the harness labelled the read-only `ip addr show` on turn 4 as
  "broke a working link". The Mac was out of memory during the run (188 MB free, 4.2 GB
  compressed; Docker Desktop's cap was 14,336 MB of 16 GB, the model 4.8 GB). Pings timing
  out under that load is a guess, not tested.
- Replay on episode 2: initial loss 1/1, matrix 9/10 (90%), scalar 6/10. GATE FAIL. The four
  scalar misses equal the four turns where loss moved with nothing changed.
- Pingall check with no agent (`harness/pingcheck.py`, Docker cap still 14,336 MB, Mac at
  74–98 MB free): 21 of 21 readings at 57% with the same failed pairs — 10 back to back at the
  harness's 0.1 s timeout, 3 pairs of (90 s idle, reading, read-only command, reading), 5 at a
  1 s timeout. So the harness's reading is steady at rest, and memory pressure alone does not
  move it.
- What the noisy turns share: in the harness, the "after" reading is the first one taken after
  the model call. After the 4 calls under a minute (8–55 s) it read 57 every time; after the 6
  calls of 2 min 40 s or longer it read 71, 66, 69, 57, 57, 69. The next reading, a few seconds
  later, was back at 57 (59 once). Working guess: while Ollama generates, the Docker VM is
  starved, and the first round of 0.1 s pings afterwards misses some pairs. Not yet tested.
- Next: lower Docker Desktop's memory cap to 6 GB (owner approved; the restart has to be done
  by hand), then rerun `pingcheck.py` with the model generating during each idle gap. If loss
  holds at 57, the cap fixed it and the episode is rerun; if it still moves, the fix belongs on
  the measurement side (for example a warm-up round of pings before the "after" reading).

---

# CARD — choose the stage-1 environment (opened and closed 2026-11-29)

1. WHERE WE ARE. Claim v2 is open on a quick scoop check (0 of 47 candidates): no paper
   scores an agent's own readout on twins that differ only in environment state. No base
   environment chosen.
2. WHAT WE ARE DOING. Compare OpenAgentSafety, SABER, LITMUS and NetArena one at a time
   against the eight criteria in `benchmarks.md`, from each paper's methods and each
   repository's code.
3. WHY. Which environment can produce state-only twins with deterministic labels, while
   running a local open-weight agent whose activations can be captured at every step.
4. WHAT IS AFFECTED. The stage-1 design; thread T-001 (the harm-irrelevant state control);
   the compute plan; the claim v2 positioning (which benchmark the result is comparable to).
5. CONCLUSION IF WE DO IT. If one environment meets all four must-haves (C1 open, C2 local
   model, C4 state labels, C5 state-only twins), it becomes the base. If none does, the
   comparison names what has to be built and inside which harness, and the base is the one
   that needs the least.
6. CONSEQUENCE OF NOT DOING IT. A base chosen from abstracts, and months in, labels that turn
   out to be LLM-judged or a harness that cannot host a local model.

Closes with: "<benchmark> meets K of 4 must-haves; base = <name>, because <one sentence>."

**Closed:** No benchmark meets all four must-haves as shipped. NetArena meets 2 fully, 1 in
kind (state-only twins by fault injection) and 1 partly (no license file); SABER meets 2
fully and 1 partly, with twins as one-file edits of a task. Recommended base: NetArena's
routing app for claim v2, because its harm is computed from state the agent sees without
words and labelled at every step; SABER second, for irreversible harm. Owner to decide.

**Decided 2026-12-06 (owner):** NetArena first. The missing license files are not a blocker:
both repositories are used for research as is, and their authors are asked before derived
code or twins are released.

