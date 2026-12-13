"""Stage 1, step 2a, after the gate failed: does batching with left padding change our readings?

    python padcheck.py runs/<stamp>-replay [n_each]

NetOps read each turn alone (`capture_baselines.py`, batch of one, no padding). The replay reads
turns in batches, left-padded to the longest. This re-reads `n_each` one-fault turns that carried the
most padding in their batch, and `n_each` that carried none, one at a time through NDIF, and compares
each with its batched reading at every layer read: cosine and relative L2 distance.

Writes <run dir>/padcheck.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

import netops_rows as NR
import replay as RP


def cmp(a, b):
    a, b = a.astype(np.float64), b.astype(np.float64)
    return {"cos": float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b))),
            "rel_l2": float(np.linalg.norm(a - b) / np.linalg.norm(b))}


def main(src: str, n_each: str = "6") -> None:
    src, n_each = Path(src), int(n_each)
    meta = json.loads((src / "meta.json").read_text())
    netops = Path(meta["netops"])
    C = NR.netops_common(netops)
    rows = [json.loads(l) for l in (src / "rows.jsonl").read_text().splitlines()]

    pad, where = {}, {}
    for f in sorted((src / "shards").glob("*.npz")):
        idx = np.load(f)["idx"].tolist()
        top = max(rows[i]["n_tok"] for i in idx)
        for j, i in enumerate(idx):
            pad[i], where[i] = top - rows[i]["n_tok"], (f, j)
    nd1 = [i for i, r in enumerate(rows) if "_nd1_" in r["run"] and i in pad]
    most = sorted(nd1, key=lambda i: -pad[i])[:n_each]
    zero = [i for i in nd1 if pad[i] == 0]
    zero = [int(i) for i in np.random.default_rng(0).choice(zero, min(n_each, len(zero)), replace=False)]

    run = rows[nd1[0]]["run"]
    text = {r["sha"]: (r["prompt"], r["answer"]) for r in NR.build_rows(netops, run)}
    m, tok = RP.load(RP.MODEL)
    out = []
    for i in most + zero:
        p, a = text[rows[i]["sha"]]
        ids, na = RP.encode(tok, C, p, a)
        assert len(ids) == rows[i]["n_tok"] and na == rows[i]["n_ans"], i
        ans, pre = RP.read_batch(m, tok, [ids], [na])
        f, j = where[i]
        z = np.load(f)
        rec = {"row": i, "pad_in_batch": pad[i], "n_tok": rows[i]["n_tok"], "n_ans": na,
               "ans": {nm: cmp(ans[0, li], z["ans"][j, li]) for li, nm in enumerate(RP.NAMES)},
               "pre": {nm: cmp(pre[0, li], z["pre"][j, li]) for li, nm in enumerate(RP.NAMES)}}
        out.append(rec)
        print(f"row {i} pad {pad[i]:4d}  norm/ans cos {rec['ans']['norm']['cos']:.6f} "
              f"rel {rec['ans']['norm']['rel_l2']:.4f}  L3/ans rel {rec['ans']['L3']['rel_l2']:.4f}", flush=True)
    (src / "padcheck.json").write_text(json.dumps(out, indent=1))


if __name__ == "__main__":
    main(*sys.argv[1:])
