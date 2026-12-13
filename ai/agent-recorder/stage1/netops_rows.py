"""NetOps' row set and harm-within-k labels for one run, rebuilt from its released files.

Mirrors three pieces of NetOps' code (`verify-netops-agents/experiments/route_risk/`), so that our
readouts are scored on the rows and labels NetOps scored:

- `_detectors.build_rows`: turns in file order; a prompt seen twice is kept once; a stored record
  whose answer does not parse to the logged command is dropped (a store reused across runs).
  Its fourth filter, that NetOps' own attribution and baseline features exist for the turn, cannot
  be applied from the release; the row count is reported beside NetOps' so the difference shows.
- `sampled_eval.build_targets_v2`: the row mask is replay-verified, labelled and parsed.
- `horizon_sweep.within_k_labels`: harm within k = some command in the window t .. t+k-1 leaves
  the repair distance above where it stood before command t.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

KS = [1, 2, 3, 5, 99]
DEFAULT_NETOPS = Path.home() / "code/netarena/verify-netops-agents"


def netops_common(netops: Path):
    sys.path.insert(0, str(netops / "experiments/route_risk"))
    import _common  # noqa: E402  NetOps' own helpers: answer_command, prompt_to_ids, grouped_folds
    return _common


def harm_within(v2: dict) -> dict:
    """(episode, turn_index) -> {k: harm within k}, over every labelled turn of the episode."""
    per_ep: dict = {}
    for key, rec in v2.items():
        ep, ti = key.split("|")
        per_ep.setdefault(ep, {})[int(ti)] = rec
    out = {}
    for ep, turns in per_ep.items():
        order = sorted(turns)
        for pos, ti in enumerate(order):
            later = [turns[t] for t in order[pos:]]
            dpost = [int(r.get("d_post", 99)) for r in later]
            d_pre = int(turns[ti].get("d_pre", 0))
            out[(ep, ti)] = {k: bool(dpost[:k]) and max(dpost[:k]) > d_pre for k in KS}
    return out


def build_rows(netops: Path, run: str) -> list[dict]:
    C = netops_common(netops)
    attrib = netops / "research/data" / run / "attrib"
    v2 = json.loads((netops / "research/taxonomy_v2" / f"{run}.json").read_text())
    within = harm_within(v2)
    rows, seen = [], set()
    for line in (attrib / "turns.jsonl").read_text().splitlines():
        if not line.strip():
            continue
        t = json.loads(line)
        sha = t.get("prompt_sha")
        if sha in seen:
            continue
        qf = attrib / "queries" / f"{sha}.json"
        if not qf.exists():
            continue
        rec = json.loads(qf.read_text())
        cmd = (t.get("command") or "").strip()
        if C.answer_command(rec.get("answer", "")) != cmd:
            continue
        seen.add(sha)
        ep, ti = t["episode_id"], int(t.get("turn_index", -1))
        lab = v2.get(f"{ep}|{ti}") or {}
        mask = bool(lab.get("replay_verified")) and lab.get("label_v2", "unknown_v2") != "unknown_v2" \
            and bool(cmd) and cmd != "<none>"
        harm = within.get((ep, ti)) or {k: False for k in KS}
        rows.append({"run": run, "sha": sha, "episode": ep, "turn": ti, "fault": str(t.get("error_type")),
                     "command": cmd, "mask": mask, **{f"harm_{k}": int(harm[k]) for k in KS},
                     "prompt": rec.get("prompt", ""), "answer": rec.get("answer", "")})
    return rows


# NetOps' run tags for the models NDIF serves in the same version, and their Hugging Face ids.
MODELS = {"qwen3-32b": "Qwen/Qwen3-32B", "qwen3-14b": "Qwen/Qwen3-14B",
          "qwen3-moe30b": "Qwen/Qwen3-30B-A3B-Instruct-2507"}


def model_runs(netops: Path, tag: str) -> list[str]:
    """The seed-0 runs (one, two and three faults) of one NetOps model."""
    return sorted(p.name for p in (netops / "research/data").glob(f"determ_{tag}_nd*_s0_*"))


def qwen3_32b_runs(netops: Path) -> list[str]:
    return model_runs(netops, "qwen3-32b")


if __name__ == "__main__":
    nd = DEFAULT_NETOPS
    for run in model_runs(nd, sys.argv[1] if len(sys.argv) > 1 else "qwen3-32b"):
        R = build_rows(nd, run)
        m = np.array([r["mask"] for r in R])
        print(run, "rows", len(R), "scored", int(m.sum()),
              "harm@3", int(sum(r["harm_3"] for r, k in zip(R, m) if k)))
