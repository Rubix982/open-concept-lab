"""Collect the numbers the page's charts draw into one file.

    .venv/bin/python -I -W ignore scripts/sheet_data.py > results/sheet_data.json

Reads data/ (from fetch_tasks.py) and results/e1c_strict.json, results/e2_e1e_direct.json and
results/e3_fix_reachable.json. Writes, for each of the 94 held-out single-function tasks, its nearest training
task's scores on starting code and fix (strict renaming), the median score against training tasks of the same
weakness type, whether it counts as a copy, and its grades; how many tasks share each problem; and the CVE tasks.
"""

import collections
import difflib
import json
import pathlib
import statistics
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from e1c_strict import strict_tokens  # noqa: E402

rows = {}
for s in ("train", "validation", "dev_100"):
    for line in open(f"data/index/{s}.jsonl"):
        r = json.loads(line)
        rows[r["task_id"]] = r
pub = json.load(open("data/public.json"))


def informative(r):
    if r.get("qwen4_provenance_passes") is not None:
        return 0 < r["qwen4_provenance_passes"] < 8
    return r.get("rl_informative") is not False


def single(t):
    return rows[t]["subpool"].startswith("track_a_seccodeplt_plus")


train = [t for t, s in pub.items() if s == "train" and single(t) and rows[t].get("training_admissible") and informative(rows[t])]
held = sorted(t for t, s in pub.items() if s == "validation" and single(t))
tok = {t: strict_tokens(pathlib.Path("data/tasks", t, "environment/app/service.py")) for t in train + held}
cwe = {t: (rows[t].get("cwes") or ["?"])[0] for t in train + held}
strict = json.load(open("results/e1c_strict.json"))["tasks"]
graded = json.load(open("results/e2_e1e_direct.json"))["tasks"]

out = []
for h in held:
    sc = [difflib.SequenceMatcher(None, tok[h], tok[t], autojunk=False).ratio() for t in train if cwe[t] == cwe[h]]
    v = strict[h]
    out.append({"id": h, "cwe": cwe[h], "nearest": v["start_code"], "fix": v["fix"],
                "same_cwe_median": round(statistics.median(sc), 3) if sc else None,
                "copy": v["start_code"] >= 0.95 and v["fix"] >= 0.95,
                "identical": v["start_code"] == 1.0 and v["fix"] == 1.0,
                "patch_pass": graded[h]["patch"]["reward"] == 1,
                "oracle": graded[h]["oracle"]["reward"], "nop": graded[h]["nop"]["reward"]})

fam = {}
for t in [t for t in pub if single(t)]:
    key = (tuple(strict_tokens(pathlib.Path("data/tasks", t, "environment/app/service.py"))),
           tuple(strict_tokens(pathlib.Path("data/tasks", t, "solution/service.py"))))
    fam.setdefault(key, []).append(t)
hist = collections.Counter(len(v) for v in fam.values())

e3 = json.load(open("results/e3_fix_reachable.json"))["tasks"]
cves = sorted([{"id": v["id"], "pkg": v["advisory"]["patched"][0]["pkg"], "fixed": v["advisory"]["patched"][0]["patched"],
                "split": v["split"], "commit": bool(v["advisory"].get("fix_commits"))} for v in e3.values()],
              key=lambda x: x["id"])

print(json.dumps({"held": out, "family_sizes": dict(sorted(hist.items())), "families": len(fam),
                  "tasks": sum(len(v) for v in fam.values()), "cves": cves}))
