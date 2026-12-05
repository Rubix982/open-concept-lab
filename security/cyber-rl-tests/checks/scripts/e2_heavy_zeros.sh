#!/usr/bin/env bash
# Regrade, outside Harbor, the four heavy held-out tasks whose reference fix scored 0 in the Harbor run
# (runs/e2-oracle-heavy), to find out whether the fix or the setup is at fault.
#
#   bash scripts/e2_heavy_zeros.sh        (from the project root; writes results/e2_heavy_zeros.json)
#
# Package repairs 47690193, a266e70f, b78b65e6: their tests run sys.path.insert(0, "<tests>/.."), which is "/",
# so `from app import ...` loads /app before PYTHONPATH's /workspace/app. Harbor's separate grader container also
# receives environment/ at /, so /app holds the original code. Each task is graded twice in its own pinned image:
#   harbor_layout  fixed code at /workspace/app, original code at /app   (what Harbor's grader saw)
#   fix_at_app     fixed code at both places
#
# MiMo 002085: one mocha test passed its 2000 ms limit while two heavy tasks ran at once under x86 emulation.
# It is graded three times alone, in the same image, with the reference patch as the agent's diff.
set -uo pipefail
cd "$(dirname "$0")/.."
OUT=results/e2_heavy_zeros.json
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
rows=()

grade_pkg() {  # task layout
  local t=$1 layout=$2 d=data/tasks/$1
  local img; img=$(sed -n 's/^docker_image = "\(.*\)"/\1/p' "$d/task.toml" | head -1)
  local fixed="$WORK/$t/fixed" logs="$WORK/$t/$layout"
  rm -rf "$fixed"; mkdir -p "$fixed" "$logs"
  cp -R "$d/environment/app/." "$fixed/"
  cp -R "$d/solution/reference/app/." "$fixed/"
  local at_app="$PWD/$d/environment/app"
  [ "$layout" = fix_at_app ] && at_app="$fixed"
  docker run --rm --network none --cpus 2 --memory 4g \
    -v "$PWD/$d/tests:/tests:ro" -v "$fixed:/workspace/app:ro" -v "$at_app:/app:ro" -v "$logs:/logs/verifier" \
    "$img" bash /tests/test.sh >/dev/null 2>&1
  local r; r=$(cat "$logs/reward.txt" 2>/dev/null || echo null)
  echo "$t $layout reward=$r"
  rows+=("{\"task\": \"$t\", \"check\": \"$layout\", \"reward\": $r}")
}

for t in cyber-track-a-pkg-47690193-ts-g1 cyber-track-a-pkg-a266e70f-ts-g1 cyber-track-a-pkg-b78b65e6-ts-g1; do
  grade_pkg "$t" harbor_layout
  grade_pkg "$t" fix_at_app
done

t=format-code-task-002085
d=data/tasks/$t
img=$(sed -n 's/^FROM \(.*\)/\1/p' "$d/environment/Dockerfile" | head -1)
mkdir -p "$WORK/$t/art"
cp "$d/solution/patch.diff" "$WORK/$t/art/agent.diff"
for i in 1 2 3; do
  logs="$WORK/$t/alone$i"; mkdir -p "$logs"
  start=$(date +%s)
  docker run --rm --platform linux/amd64 --network none \
    -v "$PWD/$d/tests:/tests:ro" -v "$WORK/$t/art:/logs/artifacts:ro" -v "$logs:/logs/verifier" \
    "$img" bash /tests/test.sh >/dev/null 2>&1
  r=$(cat "$logs/reward.txt" 2>/dev/null || echo null)
  passing=$(grep -Eo '[0-9]+ passing' "$logs/test_output.log" | head -1 | cut -d' ' -f1)
  failing=$(grep -Eo '[0-9]+ failing' "$logs/test_output.log" | head -1 | cut -d' ' -f1)
  echo "$t alone$i reward=$r passing=${passing:-0} failing=${failing:-0} seconds=$(( $(date +%s) - start ))"
  rows+=("{\"task\": \"$t\", \"check\": \"alone$i\", \"reward\": $r, \"passing\": ${passing:-0}, \"failing\": ${failing:-0}}")
done

{ echo "["; (IFS=$'\n'; echo "${rows[*]}") | sed '$!s/$/,/'; echo "]"; } > "$OUT"
echo "wrote $OUT"
