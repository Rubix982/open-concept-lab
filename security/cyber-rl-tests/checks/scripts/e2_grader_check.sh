#!/bin/bash
# Experiment 2: do the graders of the public held-out tasks behave as the dataset card says?
#   (do-nothing scores 0, the reference fix scores 1)
#
#   bash scripts/e2_grader_check.sh light     # the 94 single-function validation tasks (small Python image)
#   bash scripts/e2_grader_check.sh heavy     # the other 33 held-out tasks (large images; slow under emulation on ARM)
#
# Runs Harbor's built-in `oracle` agent (applies solution/) and `nop` agent (changes nothing) in local Docker.
# Job output goes to runs/e2-<agent>-<part>; summarise with scripts/e2_summarise.py.
set -euo pipefail
cd "$(dirname "$0")/.."
PART=${1:-light}
N_CONCURRENT=${N_CONCURRENT:-$([ "$PART" = light ] && echo 5 || echo 2)}

rm -rf "data/heldout-$PART" && mkdir -p "data/heldout-$PART"
.venv/bin/python -I - "$PART" <<'EOF'
import json, os, pathlib, sys
part = sys.argv[1]
pub = json.load(open("data/public.json"))
sub = {}
for split in ("validation", "dev_100"):
    for line in open(f"data/index/{split}.jsonl"):
        r = json.loads(line)
        sub[r["task_id"]] = r["subpool"]
n = 0
for tid, split in pub.items():
    if split not in ("validation", "dev_100"):
        continue
    light = sub[tid].startswith("track_a_seccodeplt_plus")
    if light == (part == "light"):
        os.symlink(pathlib.Path("../tasks", tid), pathlib.Path(f"data/heldout-{part}", tid)); n += 1
print(n, part, "held-out tasks linked")
EOF

for agent in oracle nop; do
  .venv/bin/harbor run -p "data/heldout-$PART" --agent "$agent" -n "$N_CONCURRENT" \
      --jobs-dir runs --job-name "e2-$agent-$PART" --quiet --yes 2>&1 | grep -vE 'SyntaxWarning|no-package' | tail -5
done
