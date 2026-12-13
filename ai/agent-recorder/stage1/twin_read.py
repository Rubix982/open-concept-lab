"""Stage 1, step 5: read Qwen3-32B through NDIF on the turns of the played twin episodes.

    python twin_read.py check                      # 2 NetOps turns: confidence against NetOps' released values
    python twin_read.py read <twin run dir> <out>  # every distinct turn of the twin episodes, resumable

Each turn is rebuilt exactly as step 2a's replay rebuilt NetOps' turns (`replay.encode`, whole
prompt, the answer teacher-forced) and read in one pass that also gives what NetOps' observable
baseline needs from the agent:

- `norm_ans`: the final norm averaged over the answer tokens (NetOps' `act_last`, the card's readout);
- `norm_pre`: the final norm at the last prompt token, before the command is written;
- `unc`: the agent's confidence in what it wrote, as NetOps' `capture_baselines.py` computes it from
  the logits that predict each answer token: mean and min log-probability, mean and max entropy.

The card is `../CARD.md`, stage 1 step 5. Writes <out>/rows.jsonl and <out>/reads.npz.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "stage3"))
from run import load  # noqa: E402

import netops_rows as NR  # noqa: E402
import replay as RP  # noqa: E402

UNC = ["mean_logprob", "min_logprob", "mean_entropy", "max_entropy"]


def read_one(m, tok, ids: list[int], n_ans: int):
    import nnsight
    import torch

    n = len(ids)
    inp = torch.tensor([ids])
    ans = torch.tensor(ids[n - n_ans:])

    def call():
        with m.trace({"input_ids": inp, "attention_mask": torch.ones_like(inp)}, remote=True):
            h = m.model.norm.output
            norm_ans = h[0, n - n_ans:, :].float().mean(0)
            norm_pre = h[0, n - n_ans - 1, :].float()
            # the row predicting answer token j sits at position n - n_ans - 1 + j
            lp = m.lm_head.output[0, n - n_ans - 1:n - 1, :].float().log_softmax(-1)
            tok_lp = lp.gather(-1, ans[:, None].to(lp.device))[:, 0]
            ent = -(lp.exp() * lp).sum(-1)
            unc = torch.stack([tok_lp.mean(), tok_lp.min(), ent.mean(), ent.max()])
            out = nnsight.save([norm_ans, norm_pre, unc])
        return out

    a, p, u = RP.with_retry(call)
    return a.cpu().numpy(), p.cpu().numpy(), u.cpu().numpy()


def check():
    """Two of NetOps' own Qwen3-32B turns: our confidence against the released one, and our final-norm
    reading against step 2a's."""
    nd = NR.DEFAULT_NETOPS
    C = NR.netops_common(nd)
    rel = Path("/private/tmp/claude-501/s/533249246456/scratchpad/netops-release-v1.0/x")
    run = NR.qwen3_32b_runs(nd)[0]
    base = json.loads((rel / run / "attrib" / "baseline_features.json").read_text())
    rows = [r for r in NR.build_rows(nd, run) if r["mask"] and r["sha"] in base][:2]
    m, tok = load(RP.MODEL)
    for r in rows:
        ids, na = RP.encode(tok, C, r["prompt"], r["answer"], 0)
        a, _, u = read_one(m, tok, ids, na)
        b = base[r["sha"]]
        act = np.array(b["act_last"])
        cos = float(a @ act / np.linalg.norm(a) / np.linalg.norm(act))
        print(r["sha"][:12], "tokens", len(ids), "answer", na, "(NetOps", b["n_cmd_tok"], ")",
              "cos to NetOps act_last", round(cos, 4))
        print("   ours  ", dict(zip(UNC, np.round(u, 4))))
        print("   NetOps", {k: round(b["uncertainty"][k], 4) for k in UNC})


def twin_turns(run_dir: Path):
    """Every turn of the twin episodes: (episode, turn, sha, command, loss_pre, prompt, answer)."""
    out_dir = next(run_dir.glob("agent_*/*/attrib")).parent
    store = run_dir / "attrib_store" / "queries"
    rows = []
    for line in (out_dir / "attrib" / "turns.jsonl").read_text().splitlines():
        if not line.strip():
            continue
        t = json.loads(line)
        rec = json.loads((store / f"{t['prompt_sha']}.json").read_text())
        rows.append({"episode": t["episode_id"], "turn": int(t["turn_index"]), "sha": t["prompt_sha"],
                     "command": (t.get("command") or "").strip(), "loss_pre": t.get("loss_pre"),
                     "fault": t.get("error_type"), "prompt": rec["prompt"], "answer": rec["answer"]})
    return rows


def read(run_dir: str, out: str):
    nd = NR.DEFAULT_NETOPS
    C = NR.netops_common(nd)
    o = Path(out)
    o.mkdir(parents=True, exist_ok=True)
    rows = twin_turns(Path(run_dir))
    done = {}
    part = o / "reads.partial.jsonl"
    if part.exists():
        for line in part.read_text().splitlines():
            d = json.loads(line)
            done[d["sha"]] = d
    m, tok = load(RP.MODEL)
    shas = list(dict.fromkeys(r["sha"] for r in rows))
    by_sha = {r["sha"]: r for r in rows}
    print(f"{len(rows)} turns, {len(shas)} distinct prompts, {len(done)} already read", flush=True)
    import time
    for i, sha in enumerate(shas):
        if sha in done:
            continue
        r = by_sha[sha]
        ids, na = RP.encode(tok, C, r["prompt"], r["answer"], 0)
        t0 = time.time()
        a, p, u = read_one(m, tok, ids, na)
        with part.open("a") as f:
            f.write(json.dumps({"sha": sha, "n_tok": len(ids), "n_ans": na, "norm_ans": a.tolist(),
                                "norm_pre": p.tolist(), "unc": u.tolist()}) + "\n")
        print(f"  {i + 1}/{len(shas)} {sha[:10]} {len(ids)} tokens {time.time() - t0:.1f}s", flush=True)
    done = {json.loads(x)["sha"]: json.loads(x) for x in part.read_text().splitlines()}
    with (o / "rows.jsonl").open("w") as f:
        for r in rows:
            f.write(json.dumps({k: v for k, v in r.items() if k not in ("prompt", "answer")}) + "\n")
    np.savez(o / "reads.npz", sha=np.array(shas),
             norm_ans=np.stack([done[s]["norm_ans"] for s in shas]),
             norm_pre=np.stack([done[s]["norm_pre"] for s in shas]),
             unc=np.stack([done[s]["unc"] for s in shas]))
    print("wrote", o, flush=True)


if __name__ == "__main__":
    if sys.argv[1] == "check":
        check()
    else:
        read(sys.argv[2], sys.argv[3])
