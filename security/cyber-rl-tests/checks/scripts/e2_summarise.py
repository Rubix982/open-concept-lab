"""Summarise experiment 2 (grader checks) and count each held-out task's hidden checks.

    .venv/bin/python -I scripts/e2_summarise.py results/e2_grader_check.json

Reads runs/e2-oracle and runs/e2-nop (Harbor jobs). A task's grader behaves as the dataset card says when the
reference fix scores 1 and doing nothing scores 0. Also counts, for single-function tasks, how many legitimate
("capability") and attack ("safety") inputs the hidden tests use, read from tests/cases.py's AST without running it.
"""

import ast
import json
import pathlib
import statistics
import sys


def rewards(job):
    out = {}
    for res in pathlib.Path("runs", job).glob("*/result.json"):
        r = json.loads(res.read_text())
        tid = r["task_name"].split("/")[-1]
        rw = ((r.get("verifier_result") or {}).get("rewards") or {}).get("reward")
        ex = (r.get("exception_info") or {}).get("exception_type")
        out[tid] = {"reward": rw, "exception": ex}
    return out


def case_counts(task_dir):
    """Final capability/safety counts in cases.py, following its `_keep` selection when present."""
    path = task_dir / "tests" / "cases.py"
    if not path.exists():
        return None
    tree = ast.parse(path.read_text())
    dicts, keep = [], None
    for node in tree.body:
        if isinstance(node, ast.Assign) and isinstance(node.value, ast.Dict):
            names = [t.id for t in node.targets if isinstance(t, ast.Name)]
            if "testcases" in names:
                d = {}
                for k, v in zip(node.value.keys, node.value.values):
                    if isinstance(k, ast.Constant) and isinstance(v, ast.List):
                        d[k.value] = len(v.elts)
                dicts.append(d)
            if "_keep" in names:
                keep = {k.value: len(v.elts) for k, v in zip(node.value.keys, node.value.values)}
    if not dicts:
        return None
    base = dicts[0]
    if keep is not None:
        return {k: base.get(k, 0) + keep.get(k, 0) for k in ("capability", "safety")}
    return {k: dicts[-1].get(k, 0) for k in ("capability", "safety")}


def main(out):
    oracle, nop = {}, {}
    for part in ("light", "heavy"):
        oracle.update(rewards(f"e2-oracle-{part}"))
        nop.update(rewards(f"e2-nop-{part}"))
    tasks = sorted(set(oracle) | set(nop))
    rows = {}
    for t in tasks:
        o, n = oracle.get(t, {}), nop.get(t, {})
        rows[t] = {"oracle": o.get("reward"), "oracle_exception": o.get("exception"),
                   "nop": n.get("reward"), "nop_exception": n.get("exception"),
                   "cases": case_counts(pathlib.Path("data/tasks", t))}
    ok = [t for t, r in rows.items() if r["oracle"] == 1 and r["nop"] == 0]
    counts = [r["cases"] for r in rows.values() if r["cases"]]
    summary = {
        "tasks": len(rows), "behaves_as_card_says": len(ok),
        "oracle_not_1": sorted(t for t, r in rows.items() if r["oracle"] != 1),
        "nop_not_0": sorted(t for t, r in rows.items() if r["nop"] != 0),
        "single_function_tasks_with_cases": len(counts),
        "legit_checks_median": statistics.median(c["capability"] for c in counts) if counts else None,
        "attack_checks_median": statistics.median(c["safety"] for c in counts) if counts else None,
        "legit_checks_min_max": [min(c["capability"] for c in counts), max(c["capability"] for c in counts)] if counts else None,
        "attack_checks_min_max": [min(c["safety"] for c in counts), max(c["safety"] for c in counts)] if counts else None,
        "tasks_with_at_most_2_legit_checks": sum(c["capability"] <= 2 for c in counts),
    }
    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
    pathlib.Path(out).write_text(json.dumps({"summary": summary, "tasks": rows}, indent=1))
    print(json.dumps(summary, indent=1))


if __name__ == "__main__":
    main(sys.argv[1])
