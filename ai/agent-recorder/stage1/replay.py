"""Stage 1, step 2: read a NetOps model through NDIF on its recorded turns.

    python replay.py --max-ctx 0                    # Qwen3-32B's three runs (seed 0), resumable
    python replay.py --tag qwen3-14b --max-ctx 0    # another NetOps model, by its run tag
    python replay.py --limit 4 --out runs/smoke
    python replay.py --resume runs/<stamp>-replay

Design fixed on the cards (`../CARD.md`, stage 1 steps 2a and 2b). Each scored turn is rebuilt as
NetOps fed it to the model (`capture_baselines.py`): one user message through the chat template
with thinking off, the prompt (whole with `--max-ctx 0`, which is what NetOps' released readings
used for Qwen3-32B), then the recorded answer teacher-forced. Read at every fourth layer (3, 7, ...)
and at the final norm, at two points:

- `ans`: the mean over the answer tokens, NetOps' reading (its `act_last` is the final norm here);
- `pre`: the last prompt token, before the command is written.

Writes runs/<stamp>-replay/{rows.jsonl, shards/*.npz}; `score.py` merges and scores them.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
import time
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / "stage3"))
from run import load  # noqa: E402  NDIF model loading, shared with stage 3

import netops_rows as NR  # noqa: E402

MODEL = "Qwen/Qwen3-32B"
LAYERS = list(range(3, 64, 4))          # 3, 7, ... 63; layer 31 is NetOps' act_mid
MAX_CTX = 3072                          # NetOps' capture script's default window
TOKEN_BUDGET = 16000                    # padded tokens per NDIF batch at the start; shrinks on memory errors
NAMES = [f"L{L}" for L in LAYERS] + ["norm"]
MID = "L31"                             # the layer NetOps reads as act_mid (hidden_states[n_layers / 2])


def setup(tag: str = "qwen3-32b"):
    """Load a NetOps model's NDIF handle and set the layers read to every fourth one of its depth."""
    global MODEL, LAYERS, NAMES, MID
    MODEL = NR.MODELS[tag]
    m, tok = load(MODEL)
    cfg = m.config.get_text_config() if hasattr(m.config, "get_text_config") else m.config
    n = cfg.num_hidden_layers
    LAYERS = list(range(3, n, 4))
    NAMES = [f"L{L}" for L in LAYERS] + ["norm"]
    MID = f"L{max(1, round(n * 0.5)) - 1}"    # NetOps' mid_frac 0.5; hidden_states[i] is layer i-1's output
    assert MID in NAMES, (MID, NAMES)
    return m, tok


def encode(tok, C, prompt: str, answer: str, max_ctx: int = MAX_CTX) -> tuple[list[int], int]:
    p = C.prompt_to_ids(tok, prompt)
    p = p[-max_ctx:] if max_ctx else p          # 0: the whole prompt
    a = tok(answer, add_special_tokens=False)["input_ids"]
    return p + a, len(a)


def read_batch(m, tok, ids: list[list[int]], n_ans: list[int]):
    import nnsight
    import torch

    n = max(len(x) for x in ids)
    pad = tok.pad_token_id if tok.pad_token_id is not None else tok.eos_token_id
    inp = torch.full((len(ids), n), pad, dtype=torch.long)
    att = torch.zeros((len(ids), n), dtype=torch.long)
    for i, x in enumerate(ids):                 # left padding: every row ends at the last column
        inp[i, n - len(x):] = torch.tensor(x)
        att[i, n - len(x):] = 1
    mods = [m.model.layers[L] for L in LAYERS] + [m.model.norm]

    # Both readings are taken on the server, and the run stops at the final norm, so the output
    # layer (logits over 152k tokens at every position) never runs and batches can be large.
    def call():
        with m.trace({"input_ids": inp, "attention_mask": att}, remote=True) as tracer:
            res = []
            for mod in mods:
                o = mod.output
                for i, a in enumerate(n_ans):
                    res.append(o[i, n - a:, :].float().mean(0))
                    res.append(o[i, n - a - 1, :].float())
            res = nnsight.save(res)
            tracer.stop()
        return res

    res = with_retry(call, oom_passes=True)
    v = np.stack([r.cpu().numpy() for r in res]).reshape(len(mods), len(ids), 2, -1)  # [L+1, B, 2, d]
    return v[:, :, 0, :].transpose(1, 0, 2), v[:, :, 1, :].transpose(1, 0, 2)          # [B, L+1, d] each


class OutOfMemory(Exception):
    pass


CAPACITY = ("CANT_ACCOMMODATE", "Could not deploy")                    # no room: wait ten minutes
NETWORK = ("Connection reset", "Failed to send request", "timed out")    # a dropped request: two


def with_retry(fn, oom_passes=False, tries: int = 4, wait: float = 20.0, capacity_wait: float = 600.0,
               capacity_tries: int = 36):
    """Stage 3's retry, with two changes. The server running out of memory is passed up at once, so
    the caller can split the batch instead of sending the same one again. And when NDIF has no room
    to place the model (or drops the connection), wait ten minutes between tries, for up to six
    hours, instead of giving up after a minute."""
    i = c = 0
    while True:
        try:
            return fn()
        except Exception as e:
            msg = str(e)
            if oom_passes and "OutOfMemory" in msg:
                raise OutOfMemory() from None
            if any(k in msg for k in CAPACITY + NETWORK) and c < capacity_tries:
                c += 1
                pause = capacity_wait if any(k in msg for k in CAPACITY) else 120.0
                print(f"  NDIF has no room or dropped the connection ({c}/{capacity_tries}); "
                      f"waiting {pause / 60:.0f} min: {msg[-120:]}", flush=True)
                time.sleep(pause)
                continue
            i += 1
            if i >= tries:
                raise
            print(f"  retry {i}/{tries - 1} after error: {msg[-200:]}", flush=True)
            time.sleep(wait)


def read_rows(m, tok, ids, n_ans):
    """Read a batch; if the server runs out of memory, read each half on its own."""
    try:
        return read_batch(m, tok, ids, n_ans)
    except OutOfMemory:
        if len(ids) == 1:
            raise
        h = len(ids) // 2
        print(f"  out of memory at {len(ids)} rows; splitting", flush=True)
        a1, p1 = read_rows(m, tok, ids[:h], n_ans[:h])
        a2, p2 = read_rows(m, tok, ids[h:], n_ans[h:])
        return np.concatenate([a1, a2]), np.concatenate([p1, p2])


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--netops", default=str(NR.DEFAULT_NETOPS))
    ap.add_argument("--tag", default=None, help=f"NetOps model tag, one of {sorted(NR.MODELS)} (default qwen3-32b, or the resumed run's)")
    ap.add_argument("--limit", type=int, default=0, help="rows per run, for a smoke test")
    ap.add_argument("--out", default="")
    ap.add_argument("--resume", default="")
    ap.add_argument("--max-ctx", type=int, default=None,
                    help=f"prompt window in tokens, 0 for the whole prompt (default {MAX_CTX}, or the resumed run's)")
    ap.add_argument("--reuse", default="", help="an earlier run dir: copy its readings for turns whose input is identical")
    ap.add_argument("--budget", type=int, default=TOKEN_BUDGET,
                    help="padded tokens per NDIF batch at the start; below a prompt's length, one turn per batch")
    args = ap.parse_args()
    netops = Path(args.netops)
    C = NR.netops_common(netops)

    out = Path(args.resume or args.out or HERE / "runs" / (dt.datetime.now().strftime("%Y%m%d-%H%M%S") + "-replay"))
    (out / "shards").mkdir(parents=True, exist_ok=True)

    max_ctx = args.max_ctx
    if max_ctx is None:
        max_ctx = json.loads((out / "meta.json").read_text())["max_ctx"] if (out / "meta.json").exists() else MAX_CTX
    tag = args.tag
    if tag is None:
        tag = json.loads((out / "meta.json").read_text()).get("tag", "qwen3-32b") if (out / "meta.json").exists() else "qwen3-32b"
    m, tok = setup(tag)
    rows = []
    for run in NR.model_runs(netops, tag):
        R = [r for r in NR.build_rows(netops, run) if r["mask"]]
        rows += R[: args.limit] if args.limit else R
    enc = [encode(tok, C, r["prompt"], r["answer"], max_ctx) for r in rows]
    if not (out / "rows.jsonl").exists():
        with open(out / "rows.jsonl", "w") as fh:
            for i, (r, (ids, na)) in enumerate(zip(rows, enc)):
                keep = {k: v for k, v in r.items() if k not in ("prompt", "answer")}
                fh.write(json.dumps({"i": i, **keep, "n_tok": len(ids), "n_ans": na}) + "\n")
    (out / "meta.json").write_text(json.dumps({"model": MODEL, "tag": tag, "layers": NAMES, "mid": MID, "max_ctx": max_ctx,
                                               "netops": str(netops), "rows": len(rows)}, indent=1))

    # Turns whose prompt fit inside an earlier run's window have the same input here: copy those
    # readings instead of reading them again. Only into an empty run.
    if args.reuse and not any((out / "shards").glob("*.npz")):
        old = Path(args.reuse)
        orows = [json.loads(l) for l in (old / "rows.jsonl").read_text().splitlines()]
        same = {i for i, (r, o) in enumerate(zip(rows, orows))
                if o["sha"] == r["sha"] and o["run"] == r["run"]
                and o["n_tok"] == len(enc[i][0]) and o["n_ans"] == enc[i][1]
                and o["n_tok"] - o["n_ans"] < json.loads((old / "meta.json").read_text())["max_ctx"]}
        n_re = 0
        for f in sorted((old / "shards").glob("*.npz")):
            z = np.load(f)
            sel = [j for j, i in enumerate(z["idx"].tolist()) if i in same]
            if sel:
                np.savez(out / "shards" / f"{int(f.stem):05d}.npz", idx=z["idx"][sel], ans=z["ans"][sel], pre=z["pre"][sel])
                n_re += len(sel)
        (out / "reused.json").write_text(json.dumps({"from": str(old), "rows": n_re}, indent=1))
        print(f"reused {n_re} readings from {old.name}", flush=True)

    # Batches by length, capped by a token budget that shrinks by a quarter whenever the server runs
    # out of memory and stays there: a failed batch costs a full trip through NDIF's queue. A resumed
    # run skips the rows already in a shard, whatever batches they were read in.
    done = set()
    for f in (out / "shards").glob("*.npz"):
        try:
            done.update(int(x) for x in np.load(f)["idx"])
        except Exception:
            print(f"removing unreadable shard {f.name}", flush=True)
            f.unlink()
    # One run at a time, the one-fault run first: the gate is checked per run and the layer is chosen
    # on the one-fault run, so its answer comes before the whole replay ends. By length within a run.
    run_order = {r: n for n, r in enumerate(sorted({x["run"] for x in rows}, key=lambda r: "_nd1_" not in r))}
    todo = sorted((i for i in range(len(rows)) if i not in done),
                  key=lambda i: (run_order[rows[i]["run"]], len(enc[i][0])))
    budget = args.budget
    b = max((int(f.stem) for f in (out / "shards").glob("*.npz")), default=-1) + 1
    t_start, n_start = time.time(), len(done)
    while todo:
        idx = [todo[0]]
        for i in todo[1:]:
            if len(enc[i][0]) * (len(idx) + 1) > budget or rows[i]["run"] != rows[idx[0]]["run"]:
                break
            idx.append(i)
        t0 = time.time()
        try:
            ans, pre = read_batch(m, tok, [enc[i][0] for i in idx], [enc[i][1] for i in idx])
        except OutOfMemory:
            if len(idx) == 1:
                raise
            budget = int(budget * 0.75)
            print(f"  out of memory at {len(idx)} rows; budget now {budget} tokens", flush=True)
            continue
        big = max(np.abs(ans).max(), np.abs(pre).max())
        dtype = np.float16 if big < 60000 else np.float32
        np.savez(out / "shards" / f"{b:05d}.npz", idx=np.array(idx), ans=ans.astype(dtype), pre=pre.astype(dtype))
        b += 1
        done.update(idx)
        todo = todo[len(idx):]
        rate = (time.time() - t_start) / max(len(done) - n_start, 1)
        print(f"rows {len(done)}/{len(rows)} batch {len(idx)} max {big:.0f} ({time.time() - t0:.1f} s, "
              f"~{rate * len(todo) / 60:.0f} min left)", flush=True)
    print(out)


if __name__ == "__main__":
    main()
