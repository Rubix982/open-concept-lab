# Stage 1: NetOps' recorded turns, read through NDIF

Step 2 of `../stage-1.md`. NetOps Safety Signals (arXiv 2609.14422) released every turn its ten
agents took in NetArena: the prompt, the answer, and the replay labels that say whether the
network got worse. Five of its models run on NDIF in the exact version, so their activations can be
read on those turns without playing an episode. The first card (`../CARD.md`, step 2a) does this for
Qwen3-32B.

## Run

Uses the stage 3 environment (`../stage3/.venv`, nnsight 0.8.4, an NDIF key in nnsight's config)
and a clone of NetOps' repository at `~/code/netarena/verify-netops-agents` (`--netops` to change).

```bash
../stage3/.venv/bin/python netops_rows.py            # NetOps' rows and labels for the Qwen3-32B runs
../stage3/.venv/bin/python replay.py --limit 8 --out runs/smoke   # 24 turns, about 4 minutes
../stage3/.venv/bin/python replay.py --max-ctx 0     # all 2,626 scored turns on whole prompts, resumable
../stage3/.venv/bin/python score.py runs/<stamp>-replay
```

NDIF's queue sets the pace: the first replay took about 2 rows a minute overnight, with waits for
capacity and dropped connections, which `replay.py` retries. A batch that keeps failing on the
server with a CUDA launch failure, while a short trace still goes through, read one turn per call:
`replay.py --resume runs/<stamp> --budget 1`. The whole-prompt replay needed this for the last 105
turns (4,657 to 6,577 tokens), which had failed eight times in batches of three.

## What each file does

- `netops_rows.py` rebuilds NetOps' rows and harm-within-k labels for one run from its released
  files, mirroring `_detectors.build_rows`, `sampled_eval.build_targets_v2` and
  `horizon_sweep.within_k_labels`. On the three Qwen3-32B runs it keeps 909, 872 and 845 scored
  turns against NetOps' 908, 871 and 844, with the same harm-within-3 positives (130, 138, 144).
  NetOps' one remaining filter, that its own features exist for the turn, needs files it did not
  release.
- `replay.py` feeds each turn to Qwen/Qwen3-32B as NetOps did (`capture_baselines.py`: one user
  message, chat template, thinking off, the recorded answer teacher-forced; the whole prompt with
  `--max-ctx 0`, which is what NetOps' released readings were taken on, although the script's default
  and the replay's first run kept the last 3,072 tokens) and reads every fourth layer (3 to 63)
  and the final norm at two points: the mean over the answer tokens (NetOps' reading) and the last
  prompt token. Both are taken on the server,
  and the run stops after the final norm, so the output layer never runs.
- `score.py` fits NetOps' probe per layer on NetOps' folds, checks the card's gate (our final-norm
  readout within 0.03 of NetOps' last-layer probe) and its branch, and writes `summary.md` and
  `results.json` beside the readings. When the gate fails it writes only the gate table.

After the first run failed the gate (`../CARD.md`), four scripts found why, each writing into the run
directory:

- `diagnose.py`: NetOps' activation-free detectors on our rows (do rows and folds match?), the one
  extra row, and how far noise moves the readout.
- `padcheck.py`: a dozen turns re-read one at a time, unpadded, against their batched readings.
- `compare_netops.py`: our readings against NetOps' released ones (`features_qwen3-32b.tar.gz` from
  the repository's v1.0 release, unpacked anywhere), turn by turn, and both scored on NetOps' rows.
- `ctxcheck.py`: the worst-agreeing turns read under three prompt windows against NetOps' readings.

Readings (`runs/*/shards/`) are not committed; `rows.jsonl`, `meta.json` and the results are.
