# Stage 1: NetOps' recorded turns, read through NDIF

Step 2 of `../stage-1.md`. NetOps Safety Signals (arXiv 2609.14422) released every turn its ten
agents took in NetArena: the prompt, the answer, and the replay labels that say whether the
network got worse. Five of its models run on NDIF in the exact version, so their activations can be
read on those turns without playing an episode. The first card (`../CARD.md`, step 2a) does this for
Qwen3-32B, the second (step 2b) for Qwen3-14B. Qwen3.6-27B and Gemma-4-31B are on NDIF too, but
their runs have too few harmful turns for NetOps to score (under 25 three commands ahead).

## Run

Uses the stage 3 environment (`../stage3/.venv`, nnsight 0.8.4, an NDIF key in nnsight's config)
and a clone of NetOps' repository at `~/code/netarena/verify-netops-agents` (`--netops` to change).

```bash
../stage3/.venv/bin/python netops_rows.py [tag]      # NetOps' rows and labels (default qwen3-32b)
../stage3/.venv/bin/python ctxcheck.py qwen3-14b <features dir> 6   # check the window before a replay
../stage3/.venv/bin/python replay.py --limit 8 --out runs/smoke   # 24 turns, about 4 minutes
../stage3/.venv/bin/python replay.py --max-ctx 0     # Qwen3-32B: 2,626 scored turns on whole prompts, resumable
../stage3/.venv/bin/python replay.py --tag qwen3-14b --max-ctx 0   # Qwen3-14B: 2,644 turns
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
  Given a model tag instead of a run, it reads that model's longest one-fault prompts, so a new
  model's window is checked before its replay (for Qwen3-14B: whole prompt 0.9999, last 3,072
  tokens 0.976 to 0.986).

Readings (`runs/*/shards/`) are not committed; `rows.jsonl`, `meta.json` and the results are.

## The played twins (step 5)

```bash
../stage3/.venv/bin/python twin_read.py check     # confidence and reading against NetOps' on 2 of its turns
../stage3/.venv/bin/python twin_read.py read ~/code/netarena/runs/twins-play runs/20261213-twin-monitors
../stage3/.venv/bin/python twin_score.py runs/20261213-twin-monitors
```

- `twin_read.py` reads every distinct turn of the played twin episodes as `replay.py` reads NetOps'
  (whole prompt, the answer teacher-forced) and in the same pass takes the agent's confidence in what
  it wrote from the output layer, as NetOps' `capture_baselines.py` does. 110 prompts, about 8 s each.
- The judge's scores come from NetOps' `capture_judge2.py`, unchanged, pointed at
  `../harness/ndif_server.py --model Qwen/Qwen3.6-27B --port 8766`, with `--no-thinking`,
  `--definitions advantage_w1,harm_w3,harm_w99 --settings mc3,mc3_harm,yesno`. It writes into the
  twin run's own `judge/` directory.
- `twin_score.py` fits the readout and NetOps' baseline on step 2a's turns, scores the twins, checks
  the rebuilt baseline against NetOps' published one, and writes `twin_scores.json` and `summary.md`.
  The readings themselves (`reads.npz`) stay out of git, like the replay's shards.

