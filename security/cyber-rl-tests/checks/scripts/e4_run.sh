#!/bin/bash
# Experiment 4: base Qwen4-35B-A3B as a pi agent on UltraCyber's public held-out repair tasks, 80-turn limit.
# Paid: Hugging Face Inference Providers, billed to the account of the token in ~/.cache/huggingface/token.
#
#   STAGE=pilot bash scripts/e4_run.sh     # the 12 public dev_100 tasks + 8 validation tasks, 1 attempt each
#   STAGE=full  bash scripts/e4_run.sh     # every public held-out repair task, 2 attempts each
#
# Runs in batches. After each batch it adds up the cost from the recorded tokens and stops before a batch whose
# worst case (every trial at 80 turns of 32k-token prompts, no cache) would take the total past CAP_USD. The total
# counts every e4 batch, pilot and full together, so the default caps are $4 for the pilot and $15 overall.
set -euo pipefail
cd "$(dirname "$0")/.."
STAGE=${STAGE:-pilot}
CAP_USD=${CAP_USD:-$([ "$STAGE" = pilot ] && echo 4 || echo 15)}   # total across pilot and full, in USD
PROVIDER=${PROVIDER:-featherless-ai}
BATCH=${BATCH:-10}
N_CONCURRENT=${N_CONCURRENT:-3}
export HF_TOKEN="$(cat ~/.cache/huggingface/token)"

.venv/bin/python -I - "$STAGE" <<'EOF' > "runs/e4-$STAGE-tasks.txt"
import json, random, sys
stage = sys.argv[1]
pub = json.load(open("data/public.json"))
pools = {}
for split in ("validation", "dev_100"):
    for line in open(f"data/index/{split}.jsonl"):
        r = json.loads(line)
        pools[r["task_id"]] = r["pool"]
dev = sorted(t for t, s in pub.items() if s == "dev_100")
val = sorted(t for t, s in pub.items() if s == "validation" and pools[t] != "authorization_policy")
if stage == "pilot":
    random.Random(0).shuffle(val)
    tasks = [(t, 1) for t in dev + val[:8]]
else:
    tasks = [(t, 2) for t in dev + val]
for t, k in tasks:
    print(t, k)
EOF

spent() { ls -d runs/e4-*-b* >/dev/null 2>&1 || { echo 0; return; }
  .venv/bin/python -I scripts/e4_summarise.py runs/e4-*-b* | .venv/bin/python -I -c 'import json,sys;print(json.load(sys.stdin)["overall"]["cost_usd"])'; }
WORST_PER_TRIAL=$(.venv/bin/python -I -c 'print(80*32768*0.06/1e6 + 80*2048*0.36/1e6)')

i=0
while read -r chunk; do
  i=$((i+1)); job="e4-$STAGE-b$(printf %02d $i)"
  [ -f "runs/$job/result.json" ] && { echo "$job done, skipping"; continue; }
  now=$(spent); k=$(echo "$chunk" | awk '{print $2; exit}'); n=$(echo "$chunk" | wc -w); n=$((n/2))
  worst=$(.venv/bin/python -I -c "print($now + $n*$k*$WORST_PER_TRIAL)")
  if .venv/bin/python -I -c "import sys; sys.exit(0 if $worst > $CAP_USD else 1)"; then
    echo "STOP: spent \$$now; the next batch could reach \$$worst, over the \$$CAP_USD cap"; break
  fi
  rm -rf "data/e4/$job" && mkdir -p "data/e4/$job"
  echo "$chunk" | xargs -n2 | while read -r t _; do ln -s "../../tasks/$t" "data/e4/$job/$t"; done
  echo "$job: $n tasks x $k attempts (spent so far \$$now)"
  .venv/bin/harbor run -p "data/e4/$job" --agent pi --model "hf/Qwen/Qwen4-35B-A3B:$PROVIDER" \
      --base-url https://router.huggingface.co/v1 --api-key-name HF_TOKEN --api-format openai_chat_completions \
      --ak version=0.85.1 --ak max_turns=80 --ak reasoning_effort=off --ak disable_web_search=true \
      -k "$k" -n "$N_CONCURRENT" --jobs-dir runs --job-name "$job" --quiet --yes < /dev/null 2>&1 \
      | grep -vE 'SyntaxWarning|no-package' | tail -3
done < <(xargs -n $((BATCH*2)) < "runs/e4-$STAGE-tasks.txt")

.venv/bin/python -I scripts/e4_summarise.py runs/e4-"$STAGE"-b* --out "results/e4-$STAGE.json"
