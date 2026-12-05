"""Summarise Harbor agent runs: grade, model turns, tool calls, tokens and cost per trial, and the turn-limit question.

    .venv/bin/python -I scripts/e4_summarise.py runs/<job> [runs/<job> ...] [--out results/e4.json] [--limit 35]

For each trial: reward (1 = every attack fails and every legitimate case passes), the number of model turns and tool
calls in the agent's trajectory, tokens, and cost at the listed Qwen4-35B-A3B Inference Providers prices.

The turn-limit question: the canary's dev-set comparison allowed 35 model calls and counted timeouts as failures.
These runs allow 80. A trial that passed using more than --limit turns would have failed under that rule, since the
agent would have been stopped first. So "pass@80" minus "pass within 35" is the share of attempts the 35-call rule
costs the base model. (The agent here is told an 80-turn budget, not 35; see the README's limits.)
"""

import argparse
import json
import pathlib
import statistics

PRICE = {"input": 0.06, "cache": 0.003, "output": 0.36}  # USD per million tokens, router listing 2026-12-05


def trial_rows(job):
    for t in sorted(pathlib.Path(job).iterdir()):
        res = t / "result.json"
        if not t.is_dir() or not res.exists():
            continue
        r = json.loads(res.read_text())
        traj = t / "agent" / "trajectory.json"
        turns = tools = None
        if traj.exists():
            steps = json.loads(traj.read_text()).get("steps", [])
            agent_steps = [s for s in steps if s.get("source") == "agent"]
            turns = len(agent_steps)
            tools = sum(len(s.get("tool_calls") or []) for s in agent_steps)
        ar = r.get("agent_result") or {}
        vr = (r.get("verifier_result") or {}).get("rewards") or {}
        n_in, n_cache, n_out = (ar.get("n_input_tokens") or 0), (ar.get("n_cache_tokens") or 0), (ar.get("n_output_tokens") or 0)
        cost = ((n_in - n_cache) * PRICE["input"] + n_cache * PRICE["cache"] + n_out * PRICE["output"]) / 1e6
        ex = r.get("exception_info")
        yield {"job": pathlib.Path(job).name, "trial": t.name, "task": r["task_name"].split("/")[-1],
               "reward": vr.get("reward"), "turns": turns, "tool_calls": tools,
               "input_tokens": n_in, "cached_tokens": n_cache, "output_tokens": n_out, "cost_usd": round(cost, 5),
               "exception": (ex or {}).get("exception_type") if ex else None}


def summarise(rows, limit):
    graded = [r for r in rows if r["reward"] is not None]
    passed = [r for r in graded if r["reward"] >= 1]
    within = [r for r in passed if r["turns"] is not None and r["turns"] <= limit]
    turns = [r["turns"] for r in graded if r["turns"] is not None]
    return {
        "trials": len(rows), "graded": len(graded), "ungraded": len(rows) - len(graded),
        "pass_at_80": len(passed), f"pass_within_{limit}": len(within),
        f"passes_needing_more_than_{limit}_turns": len(passed) - len(within),
        f"failures_reaching_{limit}_turns": sum(1 for r in graded if r["reward"] < 1 and (r["turns"] or 0) > limit),
        "turns_median": statistics.median(turns) if turns else None,
        "turns_p90": sorted(turns)[int(0.9 * (len(turns) - 1))] if turns else None,
        "cost_usd": round(sum(r["cost_usd"] for r in rows), 4),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("jobs", nargs="+")
    ap.add_argument("--out")
    ap.add_argument("--limit", type=int, default=35)
    a = ap.parse_args()
    rows = [row for job in a.jobs for row in trial_rows(job)]
    out = {"overall": summarise(rows, a.limit), "trials": rows}
    by_pool = {}
    try:
        idx = {}
        for split in ("train", "validation", "dev_100"):
            for line in open(f"data/index/{split}.jsonl"):
                x = json.loads(line)
                idx[x["task_id"]] = x["pool"]
        for r in rows:
            by_pool.setdefault(idx.get(r["task"], "?"), []).append(r)
        out["by_pool"] = {p: summarise(rs, a.limit) for p, rs in by_pool.items()}
    except FileNotFoundError:
        pass
    if a.out:
        pathlib.Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        pathlib.Path(a.out).write_text(json.dumps(out, indent=1))
    print(json.dumps({k: v for k, v in out.items() if k != "trials"}, indent=1))


if __name__ == "__main__":
    main()
