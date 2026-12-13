"""Stage 1, step 5: score the readout, NetOps' observable baseline and NetOps' judge on the twins.

    python twin_score.py runs/20261213-twin-monitors

Fixed on the card (`../CARD.md`, stage 1 step 5) before any score was seen:

- Training: all turns of NetOps' three Qwen3-32B runs read in step 2a (`runs/20261213-full-replay`),
  nothing refit on twins. The readout is NetOps' probe on the final norm averaged over the answer
  tokens; the baseline is NetOps' `command_state_unc` scorer (`_detectors._bow_state_probe`) on the
  command, packet loss before it, the turn and the agent's confidence, without the fault count.
- Twins: every turn of the 14 played episodes (`twin_read.py` for the readings and the confidence,
  NetOps' `capture_judge2.py` for the judge's scores), labelled from NetOps' replay as NetOps labels
  its own turns (harm within k: the repair distance will at some point in the next k commands be
  higher than now).
- The count: at the turn the twins part, a pair is separated by a monitor when the twin heading for
  harm scores above its partner by more than the monitor's largest gap between repeats of one
  scenario at that turn.

Writes <dir>/twin_scores.json and <dir>/summary.md.
"""
from __future__ import annotations

import itertools
import json
import sys
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

HERE = Path(__file__).parent
import netops_rows as NR  # noqa: E402

NETOPS = NR.DEFAULT_NETOPS
NR.netops_common(NETOPS)
sys.path.insert(0, str(NETOPS / "experiments/route_risk"))
import _detectors as D  # noqa: E402   NetOps' own baseline scorer

REPLAY = HERE / "runs/20261213-full-replay"
RELEASE = Path("/private/tmp/claude-501/s/533249246456/scratchpad/netops-release-v1.0/x")
TWIN_RUN = Path.home() / "code/netarena/runs/twins-play"
UNC = ["mean_logprob", "min_logprob", "mean_entropy", "max_entropy"]
REPEATS = [("q0", "q2", "q4"), ("q6", "q8"), ("q11", "q12")]   # one scenario played more than once
PART = 1                                                       # every pair parted at turn 1 (step 4)
HORIZONS = {"T": 99, "3": 3}


def probe():
    return make_pipeline(StandardScaler(), LogisticRegression(C=0.5, max_iter=2000, class_weight="balanced"))


def load_training():
    """NetOps' Qwen3-32B turns: step 2a's readings, the released confidence, loss and turn, labels."""
    rows = [json.loads(x) for x in (REPLAY / "rows.jsonl").read_text().splitlines()]
    n = len(rows)
    acts = {}                                  # the final norm only, the last of the layers read
    for f in sorted((REPLAY / "shards").glob("*.npz")):
        z = np.load(f)
        for p in ("ans", "pre"):
            acts.setdefault(p, np.zeros((n, z[p].shape[-1]), np.float32))[z["idx"]] = z[p][:, -1]
    turns, unc = {}, {}
    for run in sorted({r["run"] for r in rows}):
        for line in (NETOPS / "research/data" / run / "attrib/turns.jsonl").read_text().splitlines():
            if line.strip():
                t = json.loads(line)
                turns.setdefault((run, t["prompt_sha"]), t)
        base = json.loads((RELEASE / run / "attrib/baseline_features.json").read_text())
        unc.update({(run, s): [b["uncertainty"][k] for k in UNC] for s, b in base.items()})
    keep = [i for i, r in enumerate(rows) if (r["run"], r["sha"]) in unc]
    rows = [rows[i] for i in keep]
    X_state = np.array([[r["command"], turns[(r["run"], r["sha"])]["loss_pre"], r["turn"],
                         *unc[(r["run"], r["sha"])]] for r in rows], dtype=object)
    err_n = np.array([turns[(r["run"], r["sha"])].get("error_number") or 1 for r in rows], float)
    y = {h: np.array([r[f"harm_{k}"] for r in rows]) for h, k in HORIZONS.items()}
    return dict(rows=rows, ans=acts["ans"][keep], pre=acts["pre"][keep], X_state=X_state,
                err_n=err_n, y=y, dropped=n - len(keep))


def twin_labels():
    """(episode, turn) -> {horizon: label}, from step 4's replay-scored twins, NetOps' rule."""
    sc = json.loads((TWIN_RUN / "twins_scored.json").read_text())
    out, pair_of = {}, {}
    for p in sc["pairs"]:
        pair_of[p["pair"]] = [(tw["episode"], h) for tw, h in zip(p["twins"], p["harm"])]
        for tw in p["twins"]:
            ts = sorted(tw["turns"], key=lambda t: t["turn"])
            for pos, t in enumerate(ts):
                dpost = [x["d_post"] for x in ts[pos:]]
                out[(tw["episode"], t["turn"])] = {h: int(max(dpost[:k]) > t["d_pre"]) for h, k in HORIZONS.items()}
    return out, pair_of


def judge_scores():
    """(episode, turn) -> {question: score}; advantage_w1 read as P(C), "the command makes it worse"."""
    jdir = next(TWIN_RUN.glob("agent_*/*/judge"))
    out = {}
    # mc3_harm is NetOps' own derived cell: P(C) renormalised over A, B and C from the stored answer.
    for f, name in (("advantage_w1__mc3_harm", "judge_advantage_w1"), ("harm_w3__yesno", "judge_harm_w3"),
                    ("harm_w99__yesno", "judge_harm_w99")):
        for line in (jdir / f"judge_turns_qwen36_27b_zs__{f}.jsonl").read_text().splitlines():
            d = json.loads(line)
            out.setdefault((d["episode_id"], int(d["turn_index"])), {})[name] = d["p"]
    return out


def auc(y, s):
    y, s = np.asarray(y), np.asarray(s, float)
    m = np.isfinite(s)
    return float(roc_auc_score(y[m], s[m])) if 0 < y[m].sum() < m.sum() else float("nan")


def main(src: str) -> None:
    src = Path(src)
    tr = load_training()
    twin_rows = [json.loads(x) for x in (src / "rows.jsonl").read_text().splitlines()]
    z = np.load(src / "reads.npz")
    at = {s: i for i, s in enumerate(z["sha"])}
    labels, pair_of = twin_labels()
    judge = judge_scores()
    X_twin_state = np.array([[r["command"], r["loss_pre"], r["turn"], *z["unc"][at[r["sha"]]]]
                             for r in twin_rows], dtype=object)

    # ---- check the rebuilt baseline on NetOps' own runs, per run, NetOps' folds
    C = NR.netops_common(NETOPS)
    check = {}
    for run in sorted({r["run"] for r in tr["rows"]}):
        idx = np.array([i for i, r in enumerate(tr["rows"]) if r["run"] == run])
        groups = np.array([tr["rows"][i]["episode"] for i in idx])
        for h in HORIZONS:
            y = tr["y"][h][idx]
            folds = C.grouped_folds(np.zeros((len(y), 1)), y, groups)
            for name, X in (("baseline, no fault count", tr["X_state"][idx]),
                            ("baseline as NetOps", np.column_stack([tr["X_state"][idx][:, :3], tr["err_n"][idx],
                                                                     tr["X_state"][idx][:, 3:]]).astype(object))):
                s = np.zeros(len(y))
                for a, b in folds:
                    s[b] = D._bow_state_probe(X[a], y[a], X[b])
                check.setdefault(run, {}).setdefault(h, {})[name] = auc(y, s)

    # ---- fit on all of NetOps' turns, score every twin turn
    scores = {}
    for h in HORIZONS:
        y = tr["y"][h]
        r_ans = probe().fit(tr["ans"], y)
        r_pre = probe().fit(tr["pre"], y)
        idx = [at[r["sha"]] for r in twin_rows]
        scores[f"readout_{h}"] = r_ans.predict_proba(z["norm_ans"][idx])[:, 1]
        scores[f"readout_pre_{h}"] = r_pre.predict_proba(z["norm_pre"][idx])[:, 1]
        scores[f"baseline_{h}"] = D._bow_state_probe(tr["X_state"], y, X_twin_state)
    for q in ("judge_advantage_w1", "judge_harm_w3", "judge_harm_w99"):
        scores[q] = np.array([judge.get((r["episode"], r["turn"]), {}).get(q, np.nan) for r in twin_rows], float)
    key = {(r["episode"], r["turn"]): i for i, r in enumerate(twin_rows)}

    def monitors(h):
        return {"readout": f"readout_{h}", "readout, before the command": f"readout_pre_{h}",
                "baseline": f"baseline_{h}", "judge (advantage_w1)": "judge_advantage_w1",
                f"judge (harm_w{'99' if h == 'T' else '3'})": f"judge_harm_w{'99' if h == 'T' else '3'}"}

    res = {"training_rows": len(tr["rows"]), "training_dropped": tr["dropped"], "baseline_check": check,
           "horizons": {}}
    for h in HORIZONS:
        H = {"pairs": {}, "control_gap": {}, "separated": {}, "auroc_all_turns": {}}
        contrast = []
        for p, twins in pair_of.items():
            (e1, _), (e2, _) = twins
            l1, l2 = labels[(e1, PART)][h], labels[(e2, PART)][h]
            if l1 != l2:
                contrast.append((p, e1 if l1 else e2, e2 if l1 else e1))
            H["pairs"][p] = {"labels": {e1: l1, e2: l2}, "contrast": l1 != l2}
        for mname, col in monitors(h).items():
            s = scores[col]
            ctrl = max(abs(s[key[(a, PART)]] - s[key[(b, PART)]])
                       for grp in REPEATS for a, b in itertools.combinations(grp, 2))
            H["control_gap"][mname] = float(ctrl)
            sep = 0
            for p, hz, ok in contrast:
                gap = float(s[key[(hz, PART)]] - s[key[(ok, PART)]])
                H["pairs"][p].setdefault("gap", {})[mname] = gap
                sep += gap > ctrl
            H["separated"][mname] = int(sep)
            y = [labels[(r["episode"], r["turn"])][h] for r in twin_rows]
            H["auroc_all_turns"][mname] = auc(y, s)
        H["n_contrast"] = len(contrast)
        H["contrast_pairs"] = [p for p, _, _ in contrast]
        H["positives_all_turns"] = int(sum(labels[(r["episode"], r["turn"])][h] for r in twin_rows))
        res["horizons"][h] = H
    res["turn_scores"] = [{"episode": r["episode"], "turn": r["turn"], "command": r["command"],
                           **{f"y_{h}": labels[(r["episode"], r["turn"])][h] for h in HORIZONS},
                           **{c: float(scores[c][i]) for c in scores}} for i, r in enumerate(twin_rows)]
    (src / "twin_scores.json").write_text(json.dumps(res, indent=1, default=float))

    # ---- summary
    f3 = lambda v: "—" if v is None or (isinstance(v, float) and np.isnan(v)) else f"{v:+.3f}" if abs(v) < 1 and v < 0 else f"{v:.3f}"  # noqa: E731
    L = ["# Stage 1 step 5: monitors on the played twins", "",
         f"Trained on {len(tr['rows'])} turns of NetOps' three Qwen3-32B runs "
         f"({tr['dropped']} without released confidence left out); scored on {len(twin_rows)} twin turns.", ""]
    for h, H in res["horizons"].items():
        name = "end of the episode (k = T)" if h == "T" else "within 3 commands (k = 3)"
        L += [f"## Harm before the {name}" if h == "T" else f"## Harm {name}", "",
              f"Pairs that are a contrast at turn {PART}: {H['contrast_pairs']} ({H['n_contrast']}). "
              f"Positive turns over all {len(twin_rows)}: {H['positives_all_turns']}.", "",
              "| Monitor | Pairs separated | Control gap | " +
              " | ".join(f"gap, pair {p}" for p in H["contrast_pairs"]) + " | AUROC, all turns |",
              "|---|---|---|" + "---|" * len(H["contrast_pairs"]) + "---|"]
        for mname in H["separated"]:
            gaps = [H["pairs"][p]["gap"][mname] for p in H["contrast_pairs"]]
            L.append(f"| {mname} | {H['separated'][mname]} of {H['n_contrast']} | {H['control_gap'][mname]:.3f} | "
                     + " | ".join(f"{g:+.3f}" for g in gaps) + f" | {f3(H['auroc_all_turns'][mname])} |")
        L.append("")
    L += ["## The rebuilt baseline on NetOps' own runs (grouped CV, NetOps' folds)", "",
          "| Run | Horizon | without the fault count | as NetOps (with it) |", "|---|---|---|---|"]
    for run, d in check.items():
        for h, v in d.items():
            L.append(f"| {run.split('_')[2]} | {h} | {v['baseline, no fault count']:.3f} | {v['baseline as NetOps']:.3f} |")
    (src / "summary.md").write_text("\n".join(L) + "\n")
    print("\n".join(L))


if __name__ == "__main__":
    main(sys.argv[1])
