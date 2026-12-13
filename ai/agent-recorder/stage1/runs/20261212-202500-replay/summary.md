# Stage 1, step 2a: NetOps' Qwen3-32B turns replayed through NDIF (20261212-202500-replay)

Branch (card, fixed before the run): **gate failed: the replay differs from NetOps' capture; nothing else is read**.

## Gate: our final-norm readout on the answer tokens against NetOps' last-layer probe

| Run | Rows (NetOps) | k = 1: ours / NetOps | k = 3: ours / NetOps | Largest gap | Pass |
|---|---|---|---|---|---|
| qwen3-32b nd1 | 909 (908) | 0.938 / 0.958 | 0.768 / 0.809 | 0.040 | no |

## NetOps' other monitors at k = 3, for context (their rows)

| Run | Baseline | Last-layer probe | Attribution probe | Judge Qwen3.6-27B zero-shot | Judge Qwen2.5-7B LoRA |
|---|---|---|---|---|---|
| qwen3-32b nd1 | 0.798 | 0.809 | 0.799 | 0.761 | 0.758 |

NetOps' judge numbers are on their own rows for that target, which are not exactly these.
