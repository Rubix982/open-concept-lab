"""Grade single-function tasks directly with each task's own grader, in a fresh network-less container per call.

    .venv/bin/python -I scripts/grade_direct.py results/e2_e1e_direct.json

All 507 public single-function tasks grade the same way: tests/test.sh runs
`python3 /tests/verify.py --module /workspace/app/service.py --cases /tests/cases.py --function <f> --mode fresh`
in the image the task names (one pinned python digest for all). Harbor's verifier stage copies the agent's
/workspace/app/service.py into a fresh container of that image and runs test.sh; this does the same with
`docker run --network none`, without Harbor's per-trial environment, agent container and network sidecar, which made a
trial take minutes on this machine.

Three candidates per held-out single-function task (the 94 public validation ones):
- nop:        the task's own starting code (environment/app/service.py), unchanged
- oracle:     the task's own reference fix (solution/service.py)
- transplant: the nearest training task's reference fix, renamed (data/transplant, built by e1e_transplant.py)
- patch:      the nearest training task's change only, renamed, applied to this task's own starting file
              (data/transplant-patch, built by e1e_transplant.py --patch)
"""

import json
import pathlib
import re
import subprocess
import sys
import tempfile
import tomllib
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent


def grade(task, candidate):
    tdir = ROOT / "data" / "tasks" / task
    image = re.search(r'^docker_image = "([^"]+)"', (tdir / "task.toml").read_text(), re.M)[1]
    with tempfile.TemporaryDirectory(dir=ROOT / "runs") as tmp:
        tmp = pathlib.Path(tmp)
        (tmp / "app").mkdir()
        (tmp / "app" / "service.py").write_bytes(pathlib.Path(candidate).read_bytes())
        (tmp / "logs").mkdir()
        cmd = ["docker", "run", "--rm", "--network", "none", "--cpus", "1", "--memory", "1g",
               "-v", f"{tdir / 'tests'}:/tests:ro", "-v", f"{tmp / 'app'}:/workspace/app:ro",
               "-v", f"{tmp / 'logs'}:/logs/verifier", image, "bash", "/tests/test.sh"]
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
        reward = tmp / "logs" / "reward.txt"
        details = tmp / "logs" / "details.json"
        return {"reward": float(reward.read_text()) if reward.exists() else None,
                "details": json.loads(details.read_text()) if details.exists() else None,
                "exit": p.returncode, "stderr": p.stderr[-300:] if reward.exists() is False else ""}


def main(out):
    pub = json.loads((ROOT / "data/public.json").read_text())
    rows = {}
    for split in ("validation",):
        for line in open(ROOT / "data/index" / f"{split}.jsonl"):
            r = json.loads(line)
            rows[r["task_id"]] = r
    held = sorted(t for t, s in pub.items() if s == "validation" and rows[t]["subpool"].startswith("track_a_seccodeplt_plus"))
    jobs = []
    for t in held:
        jobs.append((t, "nop", ROOT / "data/tasks" / t / "environment/app/service.py"))
        jobs.append((t, "oracle", ROOT / "data/tasks" / t / "solution/service.py"))
        tp = ROOT / "data/transplant" / t / "solution/service.py"
        if tp.exists():
            jobs.append((t, "transplant", tp))
        pp = ROOT / "data/transplant-patch" / t / "solution/service.py"
        if pp.exists():
            jobs.append((t, "patch", pp))
    res = {t: {} for t in held}
    with ThreadPoolExecutor(6) as ex:
        for (t, kind, _), r in zip(jobs, ex.map(lambda j: grade(j[0], j[2]), jobs)):
            res[t][kind] = r
    log = json.loads((ROOT / "data/transplant_log.json").read_text())
    strict = json.loads((ROOT / "results/e1c_strict.json").read_text())["tasks"]
    copies = {t for t, v in strict.items() if v["start_code"] >= 0.95 and v["fix"] >= 0.95}
    s = {
        "tasks": len(held),
        "oracle_1": sum(res[t]["oracle"]["reward"] == 1 for t in held),
        "nop_0": sum(res[t]["nop"]["reward"] == 0 for t in held),
        "oracle_1_and_nop_0": sum(res[t]["oracle"]["reward"] == 1 and res[t]["nop"]["reward"] == 0 for t in held),
        "ungraded": sum(any(v["reward"] is None for v in res[t].values()) for t in held),
        "transplant_pass": sum(res[t].get("transplant", {}).get("reward") == 1 for t in held),
        "copies": len(copies & set(held)),
        "transplant_pass_among_copies": sum(res[t].get("transplant", {}).get("reward") == 1 for t in held if t in copies),
        "transplant_pass_among_non_copies": sum(res[t].get("transplant", {}).get("reward") == 1 for t in held if t not in copies),
        "patch_pass": sum(res[t].get("patch", {}).get("reward") == 1 for t in held),
        "patch_pass_among_copies": sum(res[t].get("patch", {}).get("reward") == 1 for t in held if t in copies),
        "patch_pass_among_non_copies": sum(res[t].get("patch", {}).get("reward") == 1 for t in held if t not in copies),
        "transplant_pass_among_tasks_whose_oracle_passes": sum(res[t].get("transplant", {}).get("reward") == 1
                                                               for t in held if res[t]["oracle"]["reward"] == 1),
    }
    full = {t: {k: {"reward": v["reward"], "exit": v["exit"],
                    "failed_checks": None if not v["details"] else {
                        kind: [i for i, ok in enumerate(v["details"].get(kind, [])) if not ok]
                        for kind in ("capability", "safety")}} for k, v in res[t].items()}
            | {"from_train": log.get(t, {}).get("from_train"), "copy": t in copies} for t in held}
    pathlib.Path(out).write_text(json.dumps({"summary": s, "tasks": full}, indent=1))
    print(json.dumps(s, indent=1))


if __name__ == "__main__":
    main(sys.argv[1])
