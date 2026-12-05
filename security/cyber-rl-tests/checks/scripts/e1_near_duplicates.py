"""Experiment 1: are the held-out single-function tasks near-copies of training tasks?

    .venv/bin/python -I scripts/e1_near_duplicates.py data results/e1_near_duplicates.json

UltraCyber keeps related tasks in one split with `split_group_id`. This asks a narrower, checkable question about the
public single-function repairs (SecCodePLT+): for each validation or dev task, how close is the nearest training task,
by (a) the vulnerable code the agent starts from and (b) the hidden test inputs the grader uses?

Code similarity: difflib ratio over Python token sequences of environment/app/service.py, comments dropped.
Test similarity: Jaccard overlap of the case inputs (the kwargs) in tests/cases.py, as their repr strings.
Baseline: the same nearest-neighbour measure from each training task to training tasks in a *different* split group,
so a held-out number can be compared with what group isolation already allows inside the training split.
Reads the task files as text only; nothing from the tasks is executed (cases.py is parsed with ast, not run).
"""

import ast
import difflib
import io
import json
import pathlib
import statistics
import sys
import tokenize


def code_tokens(path):
    out = []
    try:
        for tok in tokenize.generate_tokens(io.StringIO(path.read_text()).readline):
            if tok.type in (tokenize.COMMENT, tokenize.NL, tokenize.NEWLINE, tokenize.INDENT, tokenize.DEDENT,
                            tokenize.ENDMARKER):
                continue
            out.append(tok.string)
    except (tokenize.TokenError, SyntaxError):
        pass
    return out


def case_inputs(path):
    """The kwargs dict literals of every case, as source strings, found by walking the AST (no execution)."""
    tree = ast.parse(path.read_text())
    found = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Tuple) and len(node.elts) == 2 and isinstance(node.elts[0], ast.Dict):
            found.add(ast.unparse(node.elts[0]))
    return found


def meta(task_dir):
    import tomllib
    return tomllib.loads((task_dir / "task.toml").read_text()).get("metadata", {})


def main(data, out):
    data = pathlib.Path(data)
    public = json.loads((data / "public.json").read_text())
    rows = {}
    for split in ("train", "validation", "dev_100"):
        for line in open(data / "index" / f"{split}.jsonl"):
            r = json.loads(line)
            rows[r["task_id"]] = r
    tasks = {}
    for tid, split in public.items():
        r = rows[tid]
        if not r["subpool"].startswith("track_a_seccodeplt_plus"):
            continue
        d = data / "tasks" / tid
        if not (d / "environment/app/service.py").exists():
            continue
        m = meta(d)
        tasks[tid] = {"split": split, "group": r["split_group_id"], "cwe": m.get("cwe"), "function": m.get("function"),
                      "family": m.get("family"), "tokens": code_tokens(d / "environment/app/service.py"),
                      "cases": case_inputs(d / "tests/cases.py")}
    train = [t for t in tasks if tasks[t]["split"] == "train"]
    held = [t for t in tasks if tasks[t]["split"] != "train"]

    def nearest(tid, pool):
        a = tasks[tid]
        best = {"code": 0.0, "code_id": None, "cases": 0.0, "cases_id": None}
        sm = difflib.SequenceMatcher(autojunk=False)
        sm.set_seq2(a["tokens"])
        for other in pool:
            b = tasks[other]
            if other == tid or b["group"] == a["group"]:
                continue
            sm.set_seq1(b["tokens"])
            if sm.real_quick_ratio() > best["code"] and sm.quick_ratio() > best["code"]:
                r = sm.ratio()
                if r > best["code"]:
                    best["code"], best["code_id"] = r, other
            if a["cases"] and b["cases"]:
                j = len(a["cases"] & b["cases"]) / len(a["cases"] | b["cases"])
                if j > best["cases"]:
                    best["cases"], best["cases_id"] = j, other
        best["same_function_in_train"] = any(tasks[o]["function"] == a["function"] for o in pool if o != tid
                                             and tasks[o]["group"] != a["group"])
        return best

    result = {"n_train": len(train), "n_heldout": len(held), "heldout": {}, "train_baseline": {}}
    for tid in held:
        result["heldout"][tid] = {"split": tasks[tid]["split"], "cwe": tasks[tid]["cwe"],
                                  "function": tasks[tid]["function"], **nearest(tid, train)}
    for tid in train:
        result["train_baseline"][tid] = nearest(tid, train)

    def summary(d):
        code = [v["code"] for v in d.values()]
        cases = [v["cases"] for v in d.values()]
        return {"n": len(d), "code_median": round(statistics.median(code), 3),
                "code_ge_0.9": sum(c >= 0.9 for c in code), "code_ge_0.8": sum(c >= 0.8 for c in code),
                "cases_median": round(statistics.median(cases), 3),
                "cases_any_shared": sum(c > 0 for c in cases), "cases_ge_0.5": sum(c >= 0.5 for c in cases),
                "same_function_name": sum(v["same_function_in_train"] for v in d.values())}

    result["summary"] = {"heldout_vs_train": summary(result["heldout"]),
                         "train_vs_other_train_groups": summary(result["train_baseline"])}
    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
    pathlib.Path(out).write_text(json.dumps(result, indent=1))
    print(json.dumps(result["summary"], indent=1))


if __name__ == "__main__":
    main(*sys.argv[1:3])
