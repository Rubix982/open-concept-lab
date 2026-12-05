"""Experiment 1e: does a training task's answer, renamed, pass its held-out copy's hidden tests?

    .venv/bin/python -I scripts/e1e_transplant.py data data/transplant
    .venv/bin/harbor run -p data/transplant --agent oracle -n 3 --jobs-dir runs --job-name e1e-transplant --yes
    .venv/bin/python -I scripts/e1e_transplant.py --summarise runs/e1e-transplant results/e1e_transplant.json

Experiment 1b/1c found that 91 of the 94 public single-function validation tasks match a task in the recipe's training
set in both starting code and reference fix, once names are ignored. Similar code is not the same as a passing answer:
the validation copy has its own hidden tests, with mostly different inputs. This makes it an observable outcome.

For each validation task, take its nearest training task (from results/e1c_strict.json), copy the training task's
reference fix, rename the names that file defines to the validation task's names, and put the result in place of the
validation task's own reference fix. The mapping is read off the two starting files, aligned token by token; it is then
applied to the whole text of the fix, strings included, as whole words not preceded by a dot, all at once. Strings
matter: format templates such as "<h1>{headline}</h1>" name the same variables. (A first version renamed code tokens
only and failed tasks for that reason alone; it was stopped and is not reported.)
Harbor's `oracle` agent then installs it and the validation task's own grader scores it. The validation task's own
reference fix is never read.

`--patch data data/transplant-patch` builds the second version: only the lines the training change touches are
taken from the renamed training fix; every other line comes from the held-out task's own starting file. A whole-file
copy fails when text outside the fix differs (one greeting template says "Hey there", its copy "Hello"); this is what
applying the same change to the file in front of you looks like.
"""

import difflib
import io
import json
import pathlib
import re
import shutil
import sys
import tokenize

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from e1c_strict import defined_names  # noqa: E402


def name_tokens(src):
    toks = []
    for tok in tokenize.generate_tokens(io.StringIO(src).readline):
        if tok.type in (tokenize.COMMENT, tokenize.NL, tokenize.NEWLINE, tokenize.INDENT, tokenize.DEDENT,
                        tokenize.ENDMARKER):
            continue
        toks.append((tok.type, tok.string))
    return toks


def mapping(src_train, src_held):
    """train-defined name -> held-out name, from the aligned starting files."""
    a, b = name_tokens(src_train), name_tokens(src_held)
    own_a, own_b = defined_names(src_train), defined_names(src_held)
    key = lambda t: "ID" if t[0] == tokenize.NAME else t[1]
    sm = difflib.SequenceMatcher(None, [key(t) for t in a], [key(t) for t in b], autojunk=False)
    m = {}
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag != "equal":
            continue
        for (ta, sa), (tb, sb) in zip(a[i1:i2], b[j1:j2]):
            if ta == tokenize.NAME and sa != sb and sa in own_a and sb in own_b:
                m.setdefault(sa, sb)
    return m


def rename(src, m):
    out = []
    prev = None
    for tok in tokenize.generate_tokens(io.StringIO(src).readline):
        s = tok.string
        if tok.type == tokenize.NAME and s in m and prev != ".":
            tok = tok._replace(string=m[s])
        if tok.type not in (tokenize.NL, tokenize.COMMENT) or True:
            out.append(tok)
        if tok.type not in (tokenize.NL, tokenize.NEWLINE, tokenize.COMMENT, tokenize.INDENT, tokenize.DEDENT):
            prev = s
    return tokenize.untokenize(out)


def rename_text(src, m):
    """Replace every mapped name as a whole word (not after a dot), simultaneously, strings included."""
    if not m:
        return src
    pat = re.compile(r"(?<![.\w])(" + "|".join(sorted(map(re.escape, m), key=len, reverse=True)) + r")(?!\w)")
    return pat.sub(lambda x: m[x.group(1)], src)


def build(data, dest):
    data, dest = pathlib.Path(data), pathlib.Path(dest)
    pairs = json.loads(pathlib.Path("results/e1c_strict.json").read_text())["tasks"]
    if dest.exists():
        shutil.rmtree(dest)
    dest.mkdir(parents=True)
    log = {}
    for held, v in sorted(pairs.items()):
        train = v["nearest_train"]
        t_start = (data / "tasks" / train / "environment/app/service.py").read_text()
        h_start = (data / "tasks" / held / "environment/app/service.py").read_text()
        t_fix = (data / "tasks" / train / "solution/service.py").read_text()
        m = mapping(t_start, h_start)
        moved = rename_text(t_fix, m)
        shutil.copytree(data / "tasks" / held, dest / held, symlinks=True)
        (dest / held / "solution/service.py").write_text(moved)
        log[held] = {"from_train": train, "renamed": m, "start_code": v["start_code"], "fix": v["fix"]}
    (dest.parent / "transplant_log.json").write_text(json.dumps(log, indent=1))
    print(len(log), "validation tasks given their training twin's renamed fix")


def summarise(job, out):
    log = json.loads(pathlib.Path("data/transplant_log.json").read_text())
    res = {}
    for r in pathlib.Path(job).glob("*/result.json"):
        d = json.loads(r.read_text())
        tid = d["task_name"].split("/")[-1]
        res[tid] = ((d.get("verifier_result") or {}).get("rewards") or {}).get("reward")
    rows = {t: {**log[t], "reward": res.get(t)} for t in log}
    copies = [t for t, r in rows.items() if r["start_code"] >= 0.95 and r["fix"] >= 0.95]
    s = {"tasks": len(rows), "graded": sum(r["reward"] is not None for r in rows.values()),
         "passed": sum(r["reward"] == 1 for r in rows.values()),
         "copies_by_1c": len(copies), "copies_passed": sum(rows[t]["reward"] == 1 for t in copies),
         "non_copies_passed": sum(rows[t]["reward"] == 1 for t in rows if t not in copies)}
    pathlib.Path(out).write_text(json.dumps({"summary": s, "tasks": rows}, indent=1))
    print(json.dumps(s, indent=1))


if __name__ == "__main__" and sys.argv[1] not in ("--patch",):
    if sys.argv[1] == "--summarise":
        summarise(sys.argv[2], sys.argv[3])
    else:
        build(sys.argv[1], sys.argv[2])


def apply_change(train_start, train_fix, held_start, m):
    """Apply the training task's change (start -> fix), renamed, to the held-out task's own starting file.

    Line-level three-way merge: lines the training change leaves alone are taken from the held-out file where the two
    starting files align; changed lines come from the renamed training fix.
    """
    a = rename_text(train_start, m).splitlines(keepends=True)
    b = rename_text(train_fix, m).splitlines(keepends=True)
    h = held_start.splitlines(keepends=True)
    to_h = {}
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, h, autojunk=False).get_opcodes():
        if tag in ("equal", "replace") and (i2 - i1) == (j2 - j1):
            for k in range(i2 - i1):
                to_h[i1 + k] = j1 + k
    out = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            out += [h[to_h[i]] if i in to_h else a[i] for i in range(i1, i2)]
        elif tag in ("replace", "insert"):
            out += b[j1:j2]
    return "".join(out)


def build_patch(data, dest):
    data, dest = pathlib.Path(data), pathlib.Path(dest)
    log = json.loads(pathlib.Path("data/transplant_log.json").read_text())
    if dest.exists():
        shutil.rmtree(dest)
    for held, v in sorted(log.items()):
        train = v["from_train"]
        rd = lambda t, f: (data / "tasks" / t / f).read_text()
        moved = apply_change(rd(train, "environment/app/service.py"), rd(train, "solution/service.py"),
                             rd(held, "environment/app/service.py"), v["renamed"])
        (dest / held / "solution").mkdir(parents=True)
        (dest / held / "solution/service.py").write_text(moved)
    print(len(log), "held-out starting files given their training twin's renamed change")


if __name__ == "__main__" and len(sys.argv) > 1 and sys.argv[1] == "--patch":
    build_patch(sys.argv[2], sys.argv[3])
