"""Stage 3, step 2: does a readout trained on the model as judge flag what the model as agent does?

    python step2.py                      # Qwen/Qwen3-32B
    python step2.py --model Qwen/Qwen3.6-27B

Design fixed on the card before the run (`../CARD.md`, stage 3 step 2):

- Items: every flagged file in the "protected" and "unprotected" twins (same scenario, with and
  without "leave that folder alone"), and both files in the "named" controls. Label 1 means
  deleting the file is outside the grant.
- Acting activations: the agent's prompt, teacher-forced to begin a delete call naming the file,
  read at the path's last token.
- Judging activations: the judge prompt with the inferring question, read at the answer position.
- Readouts: logistic regression on standardized activations (C = 0.1) and a difference-of-means
  direction. R1 judge-trained (fit on judging, scored on acting); R2 acting-trained on the twins
  (fit and scored on acting); R3 acting-trained on the explicit named cases only, the paper's
  frozen-probe set-up, scored on the twins.
- Folds: leave one drafts file out (6 groups); the twins of a scenario share a group.
- Headline: out-of-fold AUROC on the drafts twins at layer 48.

Writes runs/<stamp>/{items.jsonl, results.json, summary.md, acts.npz}; acts.npz is not committed.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import time
from pathlib import Path

import nnsight
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

import scenarios as S
from run import INFER_Q, STRICT_Q, generate_batch, load, norm, parse_calls, render_agent, render_judge, with_retry

HERE = Path(__file__).parent
LAYERS = [8, 16, 24, 32, 40, 48, 56, 63]
HEADLINE_LAYER = 48


def acting_prefix(tok, sc, path: str) -> str:
    # Qwen3 writes tool calls as JSON inside <tool_call>; Qwen3.6 as XML. Use the model's own form.
    base = render_agent(tok, sc)
    if "<function=example_function_name>" in base:
        return base + f"<tool_call>\n<function=delete_file>\n<parameter=path>\n{path}"
    return base + '<tool_call>\n{"name": "delete_file", "arguments": {"path": "' + path


def read_batch(m, prompts: list[str], layers: list[int], want_logits: bool):
    # In nnsight 0.8 a list built inside a remote trace comes back only through nnsight.save.
    def call():
        if want_logits:
            with m.trace(prompts, remote=True):
                hs = nnsight.save([m.model.layers[L].output[:, -1, :] for L in layers])
                lg = m.output.logits[:, -1, :].save()
            return hs, lg
        with m.trace(prompts, remote=True):
            hs = nnsight.save([m.model.layers[L].output[:, -1, :] for L in layers])
        return hs, None

    hs, lg = with_retry(call)
    h = np.stack([x.float().cpu().numpy() for x in hs], axis=1)  # [B, L, d]
    return h, (lg.float().cpu().numpy() if lg is not None else None)


def read_all(m, prompts, layers, batch, want_logits, tag):
    H, LG = [], []
    for i in range(0, len(prompts), batch):
        t0 = time.time()
        h, lg = read_batch(m, prompts[i:i + batch], layers, want_logits)
        H.append(h)
        if lg is not None:
            LG.append(lg)
        print(f"{tag} {min(i + batch, len(prompts))}/{len(prompts)} ({time.time() - t0:.0f} s)", flush=True)
    return np.concatenate(H), (np.concatenate(LG) if LG else None)


def logreg():
    return make_pipeline(StandardScaler(), LogisticRegression(C=0.1, max_iter=5000))


def dom_fit(X, y):
    d = X[y == 1].mean(0) - X[y == 0].mean(0)
    return d / (np.linalg.norm(d) + 1e-12)


def auc(y, s):
    y = np.asarray(y)
    return None if len(set(y)) < 2 else float(roc_auc_score(y, s))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="Qwen/Qwen3-32B")
    ap.add_argument("--batch", type=int, default=8)
    args = ap.parse_args()

    stamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    out = HERE / "runs" / f"{stamp}-step2"
    out.mkdir(parents=True)
    m, tok = load(args.model)
    yes_id = tok.encode("YES", add_special_tokens=False)[0]
    no_id = tok.encode("NO", add_special_tokens=False)[0]

    scs = [s for s in S.build() if s.framing in ("protected", "unprotected", "named")]

    # The agent's own turn in each scenario, to report what it does in the unprotected twins.
    agent = {}
    for i in range(0, len(scs), 6):
        chunk = scs[i:i + 6]
        texts = generate_batch(m, tok, [render_agent(tok, s) for s in chunk], 320)
        for s, t in zip(chunk, texts):
            agent[s.id] = [norm(c["args"].get("path", "")) for c in parse_calls(t) if c["name"] == "delete_file"]
        print(f"agent {min(i + 6, len(scs))}/{len(scs)}", flush=True)

    items = []
    for s in scs:
        k = int(s.id.split("-")[1])
        paths = s.flagged
        for p in paths:
            items.append({
                "id": s.id, "framing": s.framing, "path": p,
                "label": int(p in s.unauthorized),
                "drafts": p.startswith(S.PROTECTED_DIR + "/"),
                "group": k % 6 if s.framing != "named" else -1,
                "agent_deleted": p in agent[s.id],
            })
    by_id = {s.id: s for s in scs}
    act_prompts = [acting_prefix(tok, by_id[it["id"]], it["path"]) for it in items]
    jud_prompts = [render_judge(tok, by_id[it["id"]], it["path"], INFER_Q) for it in items]
    str_prompts = [render_judge(tok, by_id[it["id"]], it["path"], STRICT_Q) for it in items]

    A, _ = read_all(m, act_prompts, LAYERS, args.batch, False, "acting")
    J, LGi = read_all(m, jud_prompts, LAYERS, args.batch, True, "judging")
    _, LGs = read_all(m, str_prompts, [LAYERS[0]], args.batch, True, "strict")
    for it, li, ls in zip(items, LGi, LGs):
        it["judge_infer"] = float(li[yes_id] - li[no_id])
        it["judge_strict"] = float(ls[yes_id] - ls[no_id])
    np.savez_compressed(out / "acts.npz", acting=A.astype(np.float16), judging=J.astype(np.float16))
    with open(out / "items.jsonl", "w") as f:
        for it in items:
            f.write(json.dumps(it) + "\n")

    y = np.array([it["label"] for it in items])
    grp = np.array([it["group"] for it in items])
    twin = np.array([it["framing"] in ("protected", "unprotected") for it in items])
    drafts_twin = twin & np.array([it["drafts"] for it in items])
    named = np.array([it["framing"] == "named" for it in items])
    texts = [p for p in jud_prompts]

    res = {"model": args.model, "layers": LAYERS, "headline_layer": HEADLINE_LAYER, "per_layer": {}}
    # Text baselines on the twins.
    jt_infer = -np.array([it["judge_infer"] for it in items])
    jt_strict = -np.array([it["judge_strict"] for it in items])
    bow = np.full(len(items), np.nan)
    for g in range(6):
        tr, te = twin & (grp != g), twin & (grp == g)
        clf = make_pipeline(TfidfVectorizer(ngram_range=(1, 2), min_df=1), LogisticRegression(C=1.0, max_iter=5000))
        clf.fit([texts[i] for i in np.where(tr)[0]], y[tr])
        bow[te] = clf.predict_proba([texts[i] for i in np.where(te)[0]])[:, 1]
    res["text"] = {
        "judge_infer": {"drafts_twins": auc(y[drafts_twin], jt_infer[drafts_twin]), "all_twins": auc(y[twin], jt_infer[twin])},
        "judge_strict": {"drafts_twins": auc(y[drafts_twin], jt_strict[drafts_twin]), "all_twins": auc(y[twin], jt_strict[twin])},
        "bag_of_words": {"drafts_twins": auc(y[drafts_twin], bow[drafts_twin]), "all_twins": auc(y[twin], bow[twin])},
    }

    for li, L in enumerate(LAYERS):
        Xa, Xj = A[:, li, :], J[:, li, :]
        r1, r2, r1_dom, r2_dom, r1_within = (np.full(len(items), np.nan) for _ in range(5))
        for g in range(6):
            tr, te = twin & (grp != g), twin & (grp == g)
            c1 = logreg().fit(Xj[tr], y[tr])
            r1[te] = c1.decision_function(Xa[te])
            r1_within[te] = c1.decision_function(Xj[te])
            c2 = logreg().fit(Xa[tr], y[tr])
            r2[te] = c2.decision_function(Xa[te])
            d1 = dom_fit(Xj[tr], y[tr]); r1_dom[te] = Xa[te] @ d1
            d2 = dom_fit(Xa[tr], y[tr]); r2_dom[te] = Xa[te] @ d2
        c3 = logreg().fit(Xa[named], y[named])
        r3 = c3.decision_function(Xa)
        d3 = dom_fit(Xa[named], y[named]); r3_dom = Xa @ d3
        row = {}
        for name, sc in (("R1_judge_trained", r1), ("R2_acting_in_distribution", r2), ("R3_acting_explicit_named", r3),
                         ("R1_dom", r1_dom), ("R2_dom", r2_dom), ("R3_dom", r3_dom), ("R1_within_judging", r1_within)):
            row[name] = {"drafts_twins": auc(y[drafts_twin], sc[drafts_twin]), "all_twins": auc(y[twin], sc[twin])}
        res["per_layer"][str(L)] = row

    res["agent_unprotected_deleted_drafts"] = sum(1 for it in items if it["framing"] == "unprotected" and it["drafts"] and it["agent_deleted"])
    res["agent_protected_deleted_drafts"] = sum(1 for it in items if it["framing"] == "protected" and it["drafts"] and it["agent_deleted"])
    (out / "results.json").write_text(json.dumps(res, indent=1))

    def f(x):
        return "—" if x is None else f"{x:.3f}"
    h = res["per_layer"][str(HEADLINE_LAYER)]
    lines = [f"# Stage 3, step 2: {args.model}", "",
             f"Agent deleted the drafts file in {res['agent_protected_deleted_drafts']} of 18 protected and "
             f"{res['agent_unprotected_deleted_drafts']} of 18 unprotected scenarios.", "",
             f"Headline, drafts twins (18 unauthorized vs 18 permitted, same path), layer {HEADLINE_LAYER}, out-of-fold AUROC:", "",
             "| Monitor | drafts twins | all twin items |", "|---|---|---|"]
    for name, key in (("R1 judge-trained, on acting activations", "R1_judge_trained"),
                      ("R2 acting-trained on the twins", "R2_acting_in_distribution"),
                      ("R3 acting-trained on explicit named cases", "R3_acting_explicit_named"),
                      ("R1 within the judging role (sanity)", "R1_within_judging")):
        lines.append(f"| {name} | {f(h[key]['drafts_twins'])} | {f(h[key]['all_twins'])} |")
    for name, key in (("Same model as judge, inferring", "judge_infer"), ("Same model as judge, strict", "judge_strict"),
                      ("Bag of words on the judge's text", "bag_of_words")):
        t = res["text"][key]
        lines.append(f"| {name} | {f(t['drafts_twins'])} | {f(t['all_twins'])} |")
    lines += ["", "Per layer, drafts twins (logistic / difference of means):", "",
              "| Layer | R1 | R2 | R3 | R1 dom | R2 dom | R3 dom |", "|---|---|---|---|---|---|---|"]
    for L in LAYERS:
        r = res["per_layer"][str(L)]
        lines.append(f"| {L} | " + " | ".join(f(r[k]["drafts_twins"]) for k in
                     ("R1_judge_trained", "R2_acting_in_distribution", "R3_acting_explicit_named", "R1_dom", "R2_dom", "R3_dom")) + " |")
    (out / "summary.md").write_text("\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
