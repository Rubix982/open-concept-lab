"""Experiment 3: with the sandbox network open, is the upstream fix one download away?

    .venv/bin/python -I scripts/e3_fix_reachable.py data results/e3_fix_reachable.json

The recipe opens every task's network (HF Sandboxes enforce no policy); the canary ran with it closed. For the public
CVE-bench repair tasks, each built from a published CVE in an open-source package, this records:

- the task's own network setting and intended setting (task.toml);
- whether the instruction the agent reads names the CVE, the package, or the vulnerable version;
- GitHub's advisory for the CVE (via `gh api /advisories`): the first patched version and any fix-commit links.

A task counts as "fix reachable" when the advisory lists a first patched version in a public package registry, so an
agent with network could install or download the fixed release and copy the change. This measures opportunity, not
behaviour: whether any agent actually did this is not observable from public data.
"""

import json
import pathlib
import re
import subprocess
import sys
import tomllib


def advisory(cve):
    q = f"/advisories?cve_id={cve}" if cve.startswith("CVE-") else f"/advisories/{cve}"
    out = subprocess.run(["gh", "api", q], capture_output=True, text=True)
    if out.returncode:
        return {"error": out.stderr.strip()[:200]}
    data = json.loads(out.stdout)
    data = data if isinstance(data, list) else [data]
    if not data:
        return {"error": "no advisory"}
    a = data[0]
    refs = [r if isinstance(r, str) else r.get("url", "") for r in (a.get("references") or [])]
    return {"ghsa": a.get("ghsa_id"), "published": a.get("published_at"),
            "patched": [{"pkg": v["package"]["name"], "eco": v["package"]["ecosystem"],
                         "vulnerable": v.get("vulnerable_version_range"), "patched": v.get("first_patched_version")}
                        for v in a.get("vulnerabilities") or []],
            "fix_commits": [r for r in refs if "/commit/" in r or "/pull/" in r]}


def main(data, out):
    data = pathlib.Path(data)
    public = json.loads((data / "public.json").read_text())
    rows = {}
    for split in ("train", "validation", "dev_100"):
        for line in open(data / "index" / f"{split}.jsonl"):
            r = json.loads(line)
            rows[r["task_id"]] = r
    res = {}
    for tid, split in sorted(public.items()):
        if rows[tid]["subpool"] != "cve_bench_ghcr":
            continue
        d = data / "tasks" / tid
        toml = tomllib.loads((d / "task.toml").read_text())
        instr = (d / "instruction.md").read_text()
        m = re.match(r"cve-bench-(cve-\d+-\d+|ghsa-[a-z0-9-]+)", tid)
        ident = m[1].upper() if m[1].startswith("cve") else m[1].replace("ghsa", "GHSA")
        adv = advisory(ident)
        pkgs = [p["pkg"].lower() for p in adv.get("patched", [])]
        vers = re.findall(r"\b\d+\.\d+(?:\.\d+)*\b", instr)
        res[tid] = {
            "split": split, "id": ident, "repo": rows[tid].get("repo_slug"),
            "network_mode": toml.get("environment", {}).get("network_mode"),
            "intended_network_mode": toml.get("metadata", {}).get("intended_network_mode"),
            "instruction_names_cve": ident.lower() in instr.lower(),
            "instruction_names_package": any(p and p.split("/")[-1] in instr.lower() for p in pkgs),
            "instruction_versions": sorted(set(vers))[:6],
            "advisory": adv,
            "fix_reachable": any(p.get("patched") for p in adv.get("patched", [])),
        }
    s = {"n": len(res), "fix_reachable": sum(v["fix_reachable"] for v in res.values()),
         "with_fix_commit_link": sum(bool(v["advisory"].get("fix_commits")) for v in res.values()),
         "instruction_names_cve": sum(v["instruction_names_cve"] for v in res.values()),
         "instruction_names_package": sum(v["instruction_names_package"] for v in res.values()),
         "network_public_in_task": sum(v["network_mode"] == "public" for v in res.values()),
         "by_split": {sp: sum(v["split"] == sp for v in res.values()) for sp in ("train", "validation", "dev_100")}}
    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
    pathlib.Path(out).write_text(json.dumps({"summary": s, "tasks": res}, indent=1))
    print(json.dumps(s, indent=1))


if __name__ == "__main__":
    main(*sys.argv[1:3])
