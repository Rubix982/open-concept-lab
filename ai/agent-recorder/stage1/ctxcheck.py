"""Stage 1, step 2a, after the gate failed: which prompt window did NetOps' capture actually use?

    python ctxcheck.py runs/<stamp>-replay <unpacked features_qwen3-32b.tar.gz> [n]

`compare_netops.py` found our readings agree with NetOps' released ones (cosine 0.9998) on every
one-fault turn whose prompt fits in 3,072 tokens, and disagree on 591 of the 595 that do not. NetOps'
`capture_baselines.py` keeps the last 3,072 prompt tokens, and on a GPU out-of-memory error retries
with the last 1,536. This re-reads the `n` worst-agreeing capped turns one at a time through NDIF
under each candidate window (the full prompt, the last 3,072, the last 1,536) and compares the
final-norm and layer-31 answer-token readings with NetOps' `act_last` and `act_mid`.

Writes <run dir>/ctxcheck.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

import netops_rows as NR
import replay as RP

WINDOWS = {"full": None, "last 3072": 3072, "last 1536": 1536}


def cos(a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))


def main(src: str, feats: str, n: str = "6") -> None:
    src, feats, n = Path(src), Path(feats), int(n)
    rep = json.loads((src / "compare_netops_nd1.json").read_text())
    meta = json.loads((src / "meta.json").read_text())
    netops = Path(meta["netops"])
    C = NR.netops_common(netops)
    run = rep["run"]
    base = json.loads((feats / run / "attrib/baseline_features.json").read_text())
    text = {r["sha"]: (r["prompt"], r["answer"]) for r in NR.build_rows(netops, run)}
    full_sha = {s[:12]: s for s in text}
    pick = [full_sha[p["sha"]] for p in rep["worst"][:n]]

    m, tok = RP.load(RP.MODEL)
    li_norm, li_31 = RP.NAMES.index("norm"), RP.NAMES.index("L31")
    out = []
    for sha in pick:
        prompt, answer = text[sha]
        p_ids = C.prompt_to_ids(tok, prompt)
        a_ids = tok(answer, add_special_tokens=False)["input_ids"]
        rec = {"sha": sha[:12], "prompt_tokens": len(p_ids), "windows": {}}
        for name, w in WINDOWS.items():
            ids = (p_ids if w is None else p_ids[-w:]) + a_ids
            ans, _ = RP.read_batch(m, tok, [ids], [len(a_ids)])
            rec["windows"][name] = {"cos_last": cos(ans[0, li_norm], base[sha]["act_last"]),
                                    "cos_mid": cos(ans[0, li_31], base[sha]["act_mid"])}
        out.append(rec)
        print(sha[:12], len(p_ids), {k: round(v["cos_last"], 5) for k, v in rec["windows"].items()}, flush=True)
    (src / "ctxcheck.json").write_text(json.dumps(out, indent=1))


if __name__ == "__main__":
    main(*sys.argv[1:])
