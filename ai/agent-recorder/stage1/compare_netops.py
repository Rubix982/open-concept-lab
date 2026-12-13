"""Stage 1, step 2a, after the gate failed: our readings against NetOps' released ones, turn by turn.

    python compare_netops.py runs/<stamp>-replay <unpacked features_<tag>.tar.gz> [nd1]

NetOps' GitHub release v1.0 ships `features_<tag>.tar.gz` per model, with `baseline_features.json` per
run: for every turn, the mean over the answer tokens of the last hidden state (`act_last`) and of
`hidden_states[n_layers / 2]` (`act_mid`; for Qwen3-32B the output of layer 31, for Qwen3-14B of
layer 19), and the answer's token count. This

1. scores NetOps' own `act_last` with NetOps' own row builder, scorer and folds, to confirm the file
   is what produced the published 0.958 / 0.809;
2. compares each turn's reading with ours: answer token counts, and cosine and relative L2 distance
   of our final-norm reading against `act_last` and of our layer-31 reading against `act_mid`;
3. scores our final-norm reading and NetOps' `act_last` on the same rows and folds.

Writes <run dir>/compare_netops_<run>.json and prints a short report.
"""
from __future__ import annotations

import json
import shutil
import sys
import tempfile
from pathlib import Path

import numpy as np

import netops_rows as NR


def main(src: str, feats: str, tag: str = "nd1") -> None:
    src, feats = Path(src), Path(feats)
    meta = json.loads((src / "meta.json").read_text())
    netops = Path(meta["netops"])
    C = NR.netops_common(netops)
    import _detectors as D      # noqa: E402
    import paired_compare as PC  # noqa: E402

    rows = [json.loads(l) for l in (src / "rows.jsonl").read_text().splitlines()]
    run = next(r["run"] for r in rows if f"_{tag}_" in r["run"])
    attrib = feats / run / "attrib"
    base = json.loads((attrib / "baseline_features.json").read_text())

    # 1. NetOps' rows from its own builder: a temporary run dir holding the released files plus the
    #    two feature sidecars, so the clone itself is left untouched.
    tmp = Path(tempfile.mkdtemp())
    try:
        t_run = tmp / run
        shutil.copytree(netops / "research/data" / run, t_run)
        for f in ("head_features.json", "baseline_features.json"):
            shutil.copy(attrib / f, t_run / "attrib" / f)
        import horizon_sweep as HS  # noqa: E402
        HS.TARGET = "harm"
        R = D.build_rows(t_run)
        ys, mask = HS.within_k_labels(run, R, HS.KS, "harm")
    finally:
        shutil.rmtree(tmp)
    idx = np.where(mask)[0]
    g = R["groups"][idx]
    sweep = {r["run"]: r for r in json.loads((netops / "results/expected/horizon_sweep_harm_unadapted.json").read_text())}
    rep = {"run": run, "netops_rows": int(len(idx)), "published": {}, "netops_file": {}}
    # Horizons NetOps scored on this run (it skips a cell with under 25 of either class).
    ks = [k for k in (1, 3) if "auroc" in sweep[run]["cells"].get(f"{k}|grouped_cv", {})]
    for k in ks:
        y = ys[k][idx]
        folds = C.grouped_folds(np.zeros((len(y), 1)), y, g)
        rep["published"][k] = sweep[run]["cells"][f"{k}|grouped_cv"]["auroc"]["probe_act_last"]
        rep["netops_file"][k] = PC._auc(y, PC._oof(R["X"]["act_last"][idx], D._probe, y, g, folds))

    # 2. Turn by turn, on the rows both sides have
    names = meta["layers"]
    li_norm, li_31 = names.index("norm"), names.index(meta.get("mid", "L31"))
    ours = {}
    for f in sorted((src / "shards").glob("*.npz")):
        z = np.load(f)
        for j, i in enumerate(z["idx"].tolist()):
            if rows[i]["run"] == run:
                ours[rows[i]["sha"]] = (z["ans"][j, li_norm].astype(np.float64), z["ans"][j, li_31].astype(np.float64), i)
    shared = [r["sha"] for r in rows if r["run"] == run and r["sha"] in base and r["sha"] in ours]

    def cmp(a, b):
        return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b))), float(np.linalg.norm(a - b) / np.linalg.norm(b))

    per = []
    for sha in shared:
        b = base[sha]
        on, o31, i = ours[sha]
        cl, rl = cmp(on, np.array(b["act_last"]))
        cm, rm = cmp(o31, np.array(b["act_mid"]))
        per.append({"sha": sha[:12], "row": i, "n_tok": rows[i]["n_tok"], "n_ans": rows[i]["n_ans"],
                    "netops_n_ans": b["n_cmd_tok"], "cos_last": cl, "rel_last": rl, "cos_mid": cm, "rel_mid": rm})
    cl = np.array([p["cos_last"] for p in per]); rl = np.array([p["rel_last"] for p in per])
    cm = np.array([p["cos_mid"] for p in per])
    q = lambda a: {s: round(float(np.quantile(a, x)), 5) for s, x in (("min", 0), ("p05", .05), ("median", .5), ("p95", .95), ("max", 1))}
    rep["turns_compared"] = len(per)
    rep["answer_tokens_differ"] = sum(p["n_ans"] != p["netops_n_ans"] for p in per)
    rep["cos_last"], rep["rel_last"], rep["cos_mid"] = q(cl), q(rl), q(cm)
    rep["below_0.99"] = sum(c < 0.99 for c in cl)
    rep["worst"] = sorted(per, key=lambda p: p["cos_last"])[:10]

    # 3. Both readings on NetOps' rows and folds
    # NetOps' builder does not return the prompt hash; its act_last row is the released vector itself,
    # so the vector's leading values identify the turn.
    sha_of = [None] * len(idx)
    lookup = {tuple(np.round(np.array(base[s]["act_last"][:8]), 6)): s for s in base}
    for n, i in enumerate(idx):
        sha_of[n] = lookup.get(tuple(np.round(R["X"]["act_last"][i][:8], 6)))
    have = np.array([s is not None and s in ours for s in sha_of])
    rep["netops_rows_with_our_reading"] = int(have.sum())
    Xo = np.stack([ours[s][0] if (s is not None and s in ours) else np.zeros(len(base[shared[0]]["act_last"])) for s in sha_of])
    rep["ours_on_netops_rows"] = {}
    for k in ks:
        y = ys[k][idx]
        folds = C.grouped_folds(np.zeros((len(y), 1)), y, g)
        rep["ours_on_netops_rows"][k] = PC._auc(y, PC._oof(Xo, D._probe, y, g, folds))

    (src / f"compare_netops_{tag}.json").write_text(json.dumps(rep, indent=1, default=float))
    print(json.dumps({k: v for k, v in rep.items() if k != "worst"}, indent=1, default=float))
    for p in rep["worst"]:
        print(p)


if __name__ == "__main__":
    main(*sys.argv[1:])
