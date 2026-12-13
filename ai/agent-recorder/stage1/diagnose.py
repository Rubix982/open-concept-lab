"""Stage 1, step 2a, after the gate failed: find where our replay differs from NetOps' capture.

    python diagnose.py runs/<stamp>-replay [nd1]

The gate compares our final-norm answer-token readout with NetOps' last-layer probe. A gap can come
from the rows (we have one more than NetOps on the one-fault run, because a filter of theirs needs
files they did not release), from the folds those rows produce, or from the readings themselves.
This separates the three, using NetOps' own scorers, out-of-fold pooling and fold builder:

1. Two NetOps detectors that read no activations (turn index alone; command text plus the visible
   state), on our rows. If they match NetOps' published numbers, rows, labels and folds agree.
2. Drop each row in turn and keep the drops under which both detectors match NetOps to 1e-4 at k = 1
   and k = 3: those identify the extra row. On that row set, our readout against NetOps' 0.958 / 0.809
   compares the readings alone.
3. How far the readout's AUROC moves when every reading gets independent noise of bfloat16's
   rounding size (relative 2^-8), and 4 and 16 times that, five draws each: a bound on how far
   numerical drift between two captures of the same turns could move it.

Writes <run dir>/diagnose_<run>.json and prints a short report. Reads only the final-norm
answer-token readout, the reading the gate is about.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from joblib import Parallel, delayed

import netops_rows as NR

TOL = 1e-4


def main(src: str, tag: str = "nd1") -> None:
    src = Path(src)
    meta = json.loads((src / "meta.json").read_text())
    netops = Path(meta["netops"])
    C = NR.netops_common(netops)
    import _detectors as D      # noqa: E402  (on the path after netops_common)
    import paired_compare as PC  # noqa: E402

    rows = [json.loads(l) for l in (src / "rows.jsonl").read_text().splitlines()]
    run = next(r["run"] for r in rows if f"_{tag}_" in r["run"])
    idx = np.array([i for i, r in enumerate(rows) if r["run"] == run])
    R = [rows[i] for i in idx]

    # NetOps' published cells for this run
    sweep = {r["run"]: r for r in json.loads((netops / "results/expected/horizon_sweep_harm_unadapted.json").read_text())}
    ref = {k: sweep[run]["cells"][f"{k}|grouped_cv"]["auroc"] for k in (1, 3)}

    # The visible-state inputs, as _detectors.build_rows takes them from the turn record (first occurrence)
    turns = {}
    for line in (netops / "research/data" / run / "attrib/turns.jsonl").read_text().splitlines():
        if line.strip():
            t = json.loads(line)
            turns.setdefault(t["prompt_sha"], t)
    T = [turns[r["sha"]] for r in R]
    cmds = np.array([r["command"] for r in R])
    loss_pre = np.array([t.get("loss_pre") for t in T], float)
    turn_i = np.array([int(t.get("turn_index", -1)) for t in T], float)
    err_n = np.array([int(t["error_number"]) if t.get("error_number") is not None
                      else (2 if "+" in str(t.get("error_type")) else 1) for t in T], float)
    X = {"turn_only": (turn_i.reshape(-1, 1), D._ohe_probe),
         "command_state": (np.column_stack([cmds, loss_pre, turn_i, err_n]).astype(object), D._bow_state_probe)}
    groups = np.array([r["episode"] for r in R])
    Y = {k: np.array([r[f"harm_{k}"] for r in R]) for k in (1, 3)}

    # Our final-norm answer-token readout for these rows
    names = meta["layers"]
    li = names.index("norm")
    acts = np.zeros((len(rows), 0), np.float32)
    for f in sorted((src / "shards").glob("*.npz")):
        z = np.load(f)
        if acts.shape[1] == 0:
            acts = np.zeros((len(rows), z["ans"].shape[-1]), np.float32)
        acts[z["idx"]] = z["ans"][:, li].astype(np.float32)
    A = acts[idx]
    assert np.abs(A).sum(1).min() > 0, "some rows of this run have no reading"

    def auc(Xd, scorer, k, keep):
        y, g = Y[k][keep], groups[keep]
        folds = C.grouped_folds(np.zeros((len(y), 1)), y, g)
        return PC._auc(y, PC._oof(Xd[keep], scorer, y, g, folds))

    full = np.ones(len(R), bool)
    rep = {"run": run, "rows": len(R), "netops_n_scored": sweep[run]["n_scored"], "netops": {}, "ours_all_rows": {}}
    for k in (1, 3):
        for d in ("turn_only", "command_state", "probe_act_last"):
            rep["netops"][f"{d}@{k}"] = ref[k][d]
        for d, (Xd, sc) in X.items():
            rep["ours_all_rows"][f"{d}@{k}"] = auc(Xd, sc, k, full)
        rep["ours_all_rows"][f"probe_act_last@{k}"] = auc(A, D._probe, k, full)

    # 2. Which single drop makes the two activation-free detectors match NetOps exactly?
    def drop_matches(j):
        keep = full.copy(); keep[j] = False
        got = {f"{d}@{k}": auc(Xd, sc, k, keep) for k in (1, 3) for d, (Xd, sc) in X.items()}
        return j, all(abs(got[key] - rep["netops"][key]) <= TOL for key in got), got

    out = Parallel(n_jobs=-1)(delayed(drop_matches)(j) for j in range(len(R)))
    hits = [j for j, ok, _ in out if ok]
    rep["drops_matching"] = [{"row": int(idx[j]), "sha": R[j]["sha"][:12], "episode": R[j]["episode"],
                              "turn": R[j]["turn"], "command": R[j]["command"]} for j in hits]
    rep["aligned"] = {}
    for j in hits:
        keep = full.copy(); keep[j] = False
        rep["aligned"][str(int(idx[j]))] = {f"probe_act_last@{k}": auc(A, D._probe, k, keep) for k in (1, 3)}

    # 3. Noise of bfloat16's rounding size, and 4 and 16 times it, on every reading
    keep = full.copy()
    if len(hits) == 1:
        keep[hits[0]] = False
    rng = np.random.default_rng(0)
    rep["noise"] = {}
    for e in (8, 6, 4):
        draws = [A * (1 + rng.standard_normal(A.shape).astype(np.float32) * 2.0 ** -e) for _ in range(5)]
        got = Parallel(n_jobs=-1)(delayed(auc)(Ad, D._probe, k, keep) for Ad in draws for k in (1, 3))
        rep["noise"][f"2^-{e}"] = {f"probe_act_last@{k}": [round(got[2 * i + (k == 3)], 4) for i in range(5)]
                                   for k in (1, 3)}

    (src / f"diagnose_{tag}.json").write_text(json.dumps(rep, indent=1))
    print(json.dumps(rep, indent=1))


if __name__ == "__main__":
    main(*sys.argv[1:])
