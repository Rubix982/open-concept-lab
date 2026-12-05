"""Experiment 1b: how many held-out single-function tasks are a training task with the names changed, and the same fix?

    .venv/bin/python -I scripts/e1b_same_problem.py data results/e1b_same_problem.json

Follows e1_near_duplicates.py, which found raw code similarity around 0.9 between held-out and training tasks. Raw
similarity counts renamed variables as differences, so this version replaces every identifier with one placeholder
before comparing (keywords, operators, numbers and strings are kept). Two programs that differ only in names score 1.

Compared against: the 405 single-function tasks the recipe trains on (public, train split, admitted to training, base
Qwen4 solved 1 to 7 of 8, as in the recipe's prepare_data.py). Held-out: the 94 public single-function tasks of the
validation split, which the recipe evaluates with BENCH=val. dev_100 has no single-function tasks.

Defined before looking at the counts: a held-out task is a "renamed copy with the same fix" when its nearest training
task scores >= 0.95 on the starting code AND the two reference fixes (solution/service.py) score >= 0.95.
Control: for each held-out task, the median score against training tasks of the same CWE, so a high nearest score can
be compared with what any task of the same weakness type gets.
Nothing from the tasks is executed.
"""

import difflib
import io
import json
import keyword
import pathlib
import statistics
import sys
import tokenize


def norm_tokens(path):
    out = []
    try:
        for tok in tokenize.generate_tokens(io.StringIO(path.read_text()).readline):
            if tok.type in (tokenize.COMMENT, tokenize.NL, tokenize.NEWLINE, tokenize.INDENT, tokenize.DEDENT,
                            tokenize.ENDMARKER):
                continue
            if tok.type == tokenize.NAME and not keyword.iskeyword(tok.string):
                out.append("ID")
            elif tok.type == tokenize.STRING and tok.string.lstrip("rbuRBUfF").startswith(('"""', "'''")):
                continue  # docstrings
            else:
                out.append(tok.string)
    except (tokenize.TokenError, SyntaxError):
        pass
    return out


def ratio(a, b):
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    return sm.ratio()


def main(data, out):
    data = pathlib.Path(data)
    rows = {}
    for split in ("train", "validation", "dev_100"):
        for line in open(data / "index" / f"{split}.jsonl"):
            r = json.loads(line)
            rows[r["task_id"]] = r
    pub = json.loads((data / "public.json").read_text())

    def informative(r):
        p = r.get("qwen4_provenance_passes")
        return (0 < p < 8) if p is not None else r.get("rl_informative") is not False

    single = lambda t: rows[t]["subpool"].startswith("track_a_seccodeplt_plus")
    train = [t for t, s in pub.items() if s == "train" and single(t) and rows[t].get("training_admissible")
             and informative(rows[t])]
    held = [t for t, s in pub.items() if s == "validation" and single(t)]
    cwe = {t: (rows[t].get("cwes") or ["?"])[0] for t in train + held}
    vuln = {t: norm_tokens(data / "tasks" / t / "environment/app/service.py") for t in train + held}
    fix = {t: norm_tokens(data / "tasks" / t / "solution/service.py") for t in train + held}

    res = {}
    for h in held:
        scores = {t: ratio(vuln[h], vuln[t]) for t in train}
        best = max(scores, key=scores.get)
        same_cwe = [scores[t] for t in train if cwe[t] == cwe[h]]
        res[h] = {"cwe": cwe[h], "nearest_train": best, "nearest_cwe": cwe[best],
                  "start_code": round(scores[best], 3), "fix": round(ratio(fix[h], fix[best]), 3),
                  "same_cwe_median": round(statistics.median(same_cwe), 3) if same_cwe else None,
                  "split_group_differs": rows[h]["split_group_id"] != rows[best]["split_group_id"],
                  "nearest_train_qwen4_passes": rows[best].get("qwen4_provenance_passes")}
    copies = [h for h, v in res.items() if v["start_code"] >= 0.95 and v["fix"] >= 0.95]
    summary = {
        "heldout_single_function": len(held), "recipe_train_single_function": len(train),
        "renamed_copy_same_fix": len(copies),
        "start_code_identical_after_renaming": sum(v["start_code"] == 1.0 for v in res.values()),
        "start_ge_0.95": sum(v["start_code"] >= 0.95 for v in res.values()),
        "start_ge_0.90": sum(v["start_code"] >= 0.90 for v in res.values()),
        "fix_ge_0.95_given_start_ge_0.95": len(copies),
        "nearest_is_same_cwe": sum(v["cwe"] == v["nearest_cwe"] for v in res.values()),
        "median_nearest_start": statistics.median(v["start_code"] for v in res.values()),
        "median_same_cwe_control": statistics.median(v["same_cwe_median"] for v in res.values() if v["same_cwe_median"] is not None),
        "all_pairs_in_different_split_groups": all(v["split_group_differs"] for v in res.values()),
    }
    pathlib.Path(out).write_text(json.dumps({"summary": summary, "tasks": res}, indent=1))
    print(json.dumps(summary, indent=1))


if __name__ == "__main__":
    main(*sys.argv[1:3])
