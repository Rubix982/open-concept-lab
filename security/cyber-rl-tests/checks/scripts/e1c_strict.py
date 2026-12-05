"""Experiment 1c: robustness check of 1b with a stricter renaming.

    .venv/bin/python -I scripts/e1c_strict.py data results/e1c_strict.json

1b replaced every identifier, so `eval(x)` and `exec(x)` looked the same. Here only names the file itself defines are
replaced (function and class names, parameters, assigned variables, loop and except targets, comprehension variables);
builtins, imported modules, attribute names after a dot, and everything else keep their spelling.
Same held-out and training sets, same >= 0.95 thresholds as 1b.
"""
import ast, difflib, io, json, keyword, pathlib, statistics, sys, tokenize
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from e1b_same_problem import main as _unused  # noqa: F401  (keeps the two scripts' selection logic side by side)


def defined_names(src):
    names = set()
    try:
        tree = ast.parse(src)
    except SyntaxError:
        return names
    for n in ast.walk(tree):
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            names.add(n.name)
        elif isinstance(n, ast.arg):
            names.add(n.arg)
        elif isinstance(n, ast.Name) and isinstance(n.ctx, (ast.Store, ast.Del)):
            names.add(n.id)
        elif isinstance(n, ast.ExceptHandler) and n.name:
            names.add(n.name)
    return names


def strict_tokens(path):
    src = path.read_text()
    own = defined_names(src)
    out, prev = [], None
    try:
        for tok in tokenize.generate_tokens(io.StringIO(src).readline):
            if tok.type in (tokenize.COMMENT, tokenize.NL, tokenize.NEWLINE, tokenize.INDENT, tokenize.DEDENT, tokenize.ENDMARKER):
                continue
            if tok.type == tokenize.STRING and tok.string.lstrip("rbuRBUfF").startswith(('"""', "'''")):
                continue
            if tok.type == tokenize.NAME and tok.string in own and prev != ".":
                out.append("ID")
            else:
                out.append(tok.string)
            prev = tok.string
    except (tokenize.TokenError, SyntaxError):
        pass
    return out


def main(data, out):
    data = pathlib.Path(data)
    rows = {}
    for split in ("train", "validation", "dev_100"):
        for line in open(data / "index" / f"{split}.jsonl"):
            r = json.loads(line); rows[r["task_id"]] = r
    pub = json.loads((data / "public.json").read_text())
    inf = lambda r: (0 < r["qwen4_provenance_passes"] < 8) if r.get("qwen4_provenance_passes") is not None else r.get("rl_informative") is not False
    single = lambda t: rows[t]["subpool"].startswith("track_a_seccodeplt_plus")
    train = [t for t, s in pub.items() if s == "train" and single(t) and rows[t].get("training_admissible") and inf(rows[t])]
    held = [t for t, s in pub.items() if s == "validation" and single(t)]
    vuln = {t: strict_tokens(data / "tasks" / t / "environment/app/service.py") for t in train + held}
    fix = {t: strict_tokens(data / "tasks" / t / "solution/service.py") for t in train + held}
    r = lambda a, b: difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()
    res = {}
    for h in held:
        sc = {t: r(vuln[h], vuln[t]) for t in train}
        b = max(sc, key=sc.get)
        res[h] = {"nearest_train": b, "start_code": round(sc[b], 3), "fix": round(r(fix[h], fix[b]), 3)}
    s = {"heldout": len(held), "train": len(train),
         "renamed_copy_same_fix": sum(v["start_code"] >= 0.95 and v["fix"] >= 0.95 for v in res.values()),
         "start_identical_after_renaming": sum(v["start_code"] == 1.0 for v in res.values()),
         "start_and_fix_identical_after_renaming": sum(v["start_code"] == 1.0 and v["fix"] == 1.0 for v in res.values()),
         "median_start": statistics.median(v["start_code"] for v in res.values()),
         "median_fix": statistics.median(v["fix"] for v in res.values())}
    pathlib.Path(out).write_text(json.dumps({"summary": s, "tasks": res}, indent=1))
    print(json.dumps(s, indent=1))


if __name__ == "__main__":
    main(*sys.argv[1:3])
