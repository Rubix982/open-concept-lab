# qwen4-cyber-check

Experiments checking the Hugging Face recipe that trains Qwen4-35B-A3B to patch security bugs with reinforcement
learning (`trl-lib/trl-recipes`, `cyber/Qwen4-35B-A3B`) and its dataset, `harness-hub/UltraCyber` v1.0. The write-up
is [What a cyber RL recipe's tests can show](https://rubix982.github.io/open-concept-lab/demos/cyber-rl-tests/index.html)
on Open Concept Lab. The code is at [github.com/Rubix982/qwen4-cyber-check](https://github.com/Rubix982/qwen4-cyber-check).
The downloaded task folders (`data/`) and Harbor's run folders (`runs/`) aren't included; `fetch_tasks.py` downloads
the task folders again.

## Setup

```sh
uv venv .venv && uv pip install --python .venv/bin/python -r requirements.txt
.venv/bin/python -I scripts/fetch_tasks.py data        # 656 public task folders, checked against SHA256SUMS
```

Docker must be running for experiments 2 and 4.

## Experiments

| | Question | Command | Output |
|---|---|---|---|
| 1 | Are held-out single-function tasks near-copies of training tasks? (raw code, test inputs) | `.venv/bin/python -I scripts/e1_near_duplicates.py data results/e1_near_duplicates.json` | `results/e1_near_duplicates.json` |
| 1b | …with every identifier renamed, against the recipe's 405 training tasks, and comparing fixes | `.venv/bin/python -I scripts/e1b_same_problem.py data results/e1b_same_problem.json` | `results/e1b_same_problem.json` |
| 1c | …renaming only names the file defines (robustness check) | `.venv/bin/python -I scripts/e1c_strict.py data results/e1c_strict.json` | `results/e1c_strict.json` |
| 1d | Build the transplants: the training twin's fix renamed, as a whole file and as a change applied to the held-out file | `.venv/bin/python -I scripts/e1e_transplant.py data data/transplant && .venv/bin/python -I scripts/e1e_transplant.py --patch data data/transplant-patch` | `data/transplant*`, `data/transplant_log.json` |
| 2 + 1e | Grade the 94 held-out single-function tasks with their own graders: unchanged code, reference fix, both transplants | `.venv/bin/python -I scripts/grade_direct.py results/e2_e1e_direct.json` | `results/e2_e1e_direct.json` |
| 2 (heavy) | The same reference-fix / do-nothing check on the other 33 held-out tasks, through Harbor | `bash scripts/e2_grader_check.sh heavy && .venv/bin/python -I scripts/e2_summarise.py results/e2_grader_check.json` | `results/e2_grader_check.json` |
| 2 (zeros) | Regrade outside Harbor the 4 heavy tasks whose reference fix scored 0: 3 package repairs with and without the fix at `/app`, MiMo 002085 alone three times | `bash scripts/e2_heavy_zeros.sh` | `results/e2_heavy_zeros.json` |
| 0 | Recompute the published comparisons (sign tests, intervals, the unpublished package-repair row) | `.venv/bin/python -I scripts/e0_published_numbers.py results/e0_published_numbers.json` | `results/e0_published_numbers.json` |
| 3 | With the network open, is a CVE task's fixed release one download away? | `.venv/bin/python -I scripts/e3_fix_reachable.py data results/e3_fix_reachable.json` (needs `gh`) | `results/e3_fix_reachable.json` |
| page | The numbers the page's charts draw | `.venv/bin/python -I -W ignore scripts/sheet_data.py > results/sheet_data.json` | `results/sheet_data.json` |
| 4 | How many of base Qwen4's passes need more than 35 model turns? (paid; not run yet) | `STAGE=pilot bash scripts/e4_run.sh`, then `STAGE=full` | `results/e4-<stage>.json` |

Experiment 4 calls Hugging Face Inference Providers with the token in `~/.cache/huggingface/token` and is billed to
that account. It runs in batches and stops before a batch whose worst case would take the total spent on experiment 4
so far past `CAP_USD` (default $4 for the pilot, $15 for pilot and full together).

`grade_direct.py` runs each task's own `tests/test.sh` in a fresh `docker run --network none` container of the task's
pinned image, which is what Harbor's verifier stage does, without Harbor's per-trial setup (minutes per trial on this
machine). Before switching, Harbor and direct grading were compared on 30 gradings they shared (15 reference fixes, 15
transplants) and agreed on all 30.

## Known limits

- Experiment 4 runs pi 0.85.1 through a hosted provider with the task network open (pi installs inside the task
  container), and the agent is told its 80-turn budget. The canary it is compared with ran a pre-release snapshot on
  vLLM with the network closed.
- No trained adapter is public, so nothing here compares base and trained models.
- Only 12 of dev_100's 100 task folders are public, and none of its crash-reproduction tasks.
- Task code under `data/` is downloaded and untrusted. It is only run inside Docker, by Harbor or `grade_direct.py` (no network).
