# CARD — one routing episode on this Mac (opened 2026-12-06)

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
- Next: episode 2 with the fix, for a replay check on commands that change the network.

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

