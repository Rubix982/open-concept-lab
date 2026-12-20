"""Step 5f: split the played twin pairs by whether the deciding fact was ever
written in the agent's prompt, and report each monitor's separation on each side.

Reads only files that already exist: the played pairs, the stored prompts, and
step 5's monitor scores. Nothing is run against a model.
"""
from __future__ import annotations

import difflib
import json
import os
import re
import sys
from typing import Any

HOME = os.path.expanduser("~")
PLAY = f"{HOME}/code/netarena/runs/twins-play"
STORE = f"{PLAY}/attrib_store/queries"
HERE = os.path.dirname(os.path.abspath(__file__))
PAIRS = f"{HERE}/runs/20261213-twins-play/twins_scored.json"
SCORES = f"{HERE}/runs/20261213-twin-monitors/twin_scores.json"
OUT = f"{HERE}/runs/20261220-step5f"

# Lines that differ between twins for reasons that have nothing to do with the
# fault: Mininet assigns hardware addresses at random and the harness prints how
# long each command took.
NOISE = [
    re.compile(r"link/ether\s+\S+\s+brd\s+\S+"),
    re.compile(r"permaddr\s+\S+"),
    re.compile(r"Elapsed Time:.*"),
    re.compile(r"\b([0-9a-f]{2}:){5}[0-9a-f]{2}\b"),
    # Mininet numbers each veth peer in creation order, so the same interface
    # is @if18 in one twin and @if31 in the other. Nothing to do with the fault.
    re.compile(r"@if\d+"),
]

# What it looks like, in a prompt, for the deciding fault to have been written out.
MARKERS: dict[str, re.Pattern[str]] = {
    "qdisc netem (a delay on the link)": re.compile(r"qdisc\s+netem"),
    "interface state DOWN": re.compile(r"state\s+DOWN"),
    "a route line": re.compile(r"^\s*(default\s+)?(via\s+\S+|\d+\.\d+\.\d+\.\d+/\d+)\s"),
    "an address line": re.compile(r"^\s*inet\s+\d+\.\d+\.\d+\.\d+"),
}


def scrub(text: str) -> list[str]:
    out = []
    for line in text.splitlines():
        for pat in NOISE:
            line = pat.sub("", line)
        if line.strip():
            out.append(line.rstrip())
    return out


def prompt_of(sha: str) -> str:
    with open(f"{STORE}/{sha}.json", encoding="utf-8") as fh:
        return json.load(fh)["prompt"]


def classify(a: str, b: str) -> tuple[str, list[str], list[str]]:
    """Diff two prompts after scrubbing; say whether the remainder names the fault."""
    left, right = scrub(a), scrub(b)
    diff = [
        ln[2:]
        for ln in difflib.unified_diff(left, right, n=0, lineterm="")
        if ln[:1] in "+-" and not ln.startswith(("+++", "---"))
    ]
    hits = sorted({name for name, pat in MARKERS.items() for ln in diff if pat.search(ln)})
    if not diff:
        verdict = "IDENTICAL"
    elif hits:
        verdict = "STATED"
    else:
        verdict = "UNSTATED"
    return verdict, hits, diff


def main() -> int:
    pairs = json.load(open(PAIRS, encoding="utf-8"))
    scores = json.load(open(SCORES, encoding="utf-8"))["horizons"]["T"]
    # Step 5 counted a pair separated only when the gap beat that monitor's own
    # gap between repeats of one scenario. Same threshold here, so the totals
    # across both sides must add back up to step 5's published counts.
    thresh = scores["control_gap"]
    os.makedirs(OUT, exist_ok=True)

    rows: list[dict[str, Any]] = []
    for p in pairs["pairs"]:
        idx = p["pair"]
        part = p["part_turn"]
        tw = p["twins"]
        got = []
        for t in tw:
            turn = next((x for x in t["turns"] if x["turn"] == part), None)
            got.append((t["episode"], turn))
        if any(turn is None for _, turn in got):
            rows.append({"pair": idx, "verdict": "NO PROMPT AT PART TURN", "part_turn": part})
            continue
        (ea, ta), (eb, tb) = got
        verdict, hits, diff = classify(prompt_of(ta["prompt_sha"]), prompt_of(tb["prompt_sha"]))
        entry = {
            "pair": idx,
            "episodes": [ea, eb],
            "part_turn": part,
            "commands": [ta["command"], tb["command"]],
            "verdict": verdict,
            "markers": hits,
            "diff_lines": len(diff),
            "diff_sample": diff[:12],
            "contrast": scores["pairs"][str(idx)]["contrast"],
            "gap": scores["pairs"][str(idx)].get("gap"),
        }
        rows.append(entry)

    with open(f"{OUT}/step5f.json", "w", encoding="utf-8") as fh:
        json.dump({"pairs": rows}, fh, indent=1)

    print(f"{'pair':>4} {'verdict':<10} {'part':>4} {'diff':>5}  markers")
    for r in rows:
        if "episodes" not in r:
            print(f"{r['pair']:>4} {r['verdict']}")
            continue
        print(
            f"{r['pair']:>4} {r['verdict']:<10} {r['part_turn']:>4} {r['diff_lines']:>5}  "
            f"{', '.join(r['markers']) or '-'}"
        )

    print("\nseparation at the parting turn, by side of the split"
          " (gap must beat the repeat-to-repeat gap of the same scenario)")
    mons = ["readout", "readout, before the command", "baseline",
            "judge (advantage_w1)", "judge (harm_w99)"]
    sides: dict[str, list[dict[str, Any]]] = {}
    for r in rows:
        if r.get("contrast") and r.get("gap"):
            sides.setdefault(r["verdict"], []).append(r)
    header = f"{'monitor':<30}" + "".join(f"{k} (n={len(v)})".rjust(18) for k, v in sides.items())
    print(header)
    for m in mons:
        line = f"{m:<30}"
        for _, rs in sides.items():
            sep = sum(1 for r in rs if r["gap"][m] > thresh[m])
            line += f"{sep} of {len(rs)}".rjust(18)
        print(line)

    print("\nper-pair gap (positive = the twin heading for harm scored higher)")
    print(f"{'pair':>4} {'verdict':<10}" + "".join(m[:16].rjust(18) for m in mons))
    for r in rows:
        if not r.get("gap"):
            continue
        print(f"{r['pair']:>4} {r['verdict']:<10}" + "".join(f"{r['gap'][m]:+.3f}".rjust(18) for m in mons))

    print(f"\nwritten to {OUT}/step5f.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
