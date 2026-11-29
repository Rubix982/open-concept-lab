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

