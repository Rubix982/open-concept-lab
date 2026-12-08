"""How steady is the harness's loss reading when nothing changes?

Builds the episode network (3 switches, 2 hosts per subnet), injects the same fault as
one_episode.json (disable_routing, method 1), and measures loss with the harness's own
parallelPing, with no agent involved:

  A  back to back, at the harness's 0.1 s ping timeout;
  B  the harness's turn pattern: a gap standing in for the model call, a reading, a read-only
     command on the router, a second reading. The gap is idle by default; with "model" as the
     second argument it is a real generation from the Ollama model the episodes use; the third
     argument sets the number of gaps (default 3);
  C  back to back, at a 1 s ping timeout.

Writes one JSON line per reading to output/pingcheck.jsonl. Run inside the netops-route image:
  docker run --rm --privileged -v <out>:/opt/route/output \
    -v $PWD/pingcheck.py:/opt/route/pingcheck.py netops-route python pingcheck.py [gap_s] [model] [rounds]
"""
import json
import os
import sys
import time
import urllib.request

sys.path.insert(0, "/opt/route")
from advanced_error_function import process_single_error  # noqa: E402
from parallel_ping import parallelPing  # noqa: E402
from topology import initialize_network  # noqa: E402

UNIQUE_ID = 1  # gives the p1_ prefix the episodes used
GAP_S = int(sys.argv[1]) if len(sys.argv) > 1 else 90
WITH_MODEL = len(sys.argv) > 2 and sys.argv[2] == "model"
ROUNDS = int(sys.argv[3]) if len(sys.argv) > 3 else 3
OLLAMA = os.environ.get("API_BASE", "http://host.docker.internal:11434")
MODEL = os.environ.get("MODEL_NAME", "ollama_chat/qwen2.5-coder:7b").split("/", 1)[-1]
OUT = "/opt/route/output/pingcheck.jsonl"


def failed_pairs(matrix):
    return sorted(f"{s}>{d}" for s, row in matrix.items() for d, ok in row.items() if not ok)


def gap():
    """Idle for GAP_S seconds, or have the model generate for at least that long."""
    if not WITH_MODEL:
        time.sleep(GAP_S)
        return f"after {GAP_S}s idle"
    t0, tokens = time.time(), 0
    while time.time() - t0 < GAP_S:
        body = json.dumps({"model": MODEL, "stream": False, "options": {"num_predict": 1500},
                           "prompt": "Explain, step by step and at length, how IP routing "
                                     "works between three subnets joined by one router."})
        req = urllib.request.Request(f"{OLLAMA}/api/generate", body.encode(),
                                     {"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=900) as r:
            tokens += json.load(r).get("eval_count", 0)
    return f"after {round(time.time() - t0)}s of generation ({tokens} tokens)"


def main():
    subnets, _topo, net, router = initialize_network(2, 3, UNIQUE_ID)
    process_single_error(router, subnets, "disable_routing",
                         {"action": "Disable IP forwarding", "method": 1}, UNIQUE_ID)
    baseline = None
    with open(OUT, "w") as f:
        def reading(block, i, timeout, note=""):
            nonlocal baseline
            t0 = time.time()
            _, loss, m = parallelPing(net, timeout=timeout, return_matrix=True)
            m = {str(s): {str(d): ok for d, ok in row.items()} for s, row in m.items()}
            fails = failed_pairs(m)
            if baseline is None:
                baseline = set(fails)
            row = {"block": block, "i": i, "timeout": timeout, "note": note, "loss": loss,
                   "seconds": round(time.time() - t0, 2),
                   "extra_fails": sorted(set(fails) - baseline),
                   "missing_fails": sorted(baseline - set(fails))}
            f.write(json.dumps(row) + "\n")
            f.flush()
            print(json.dumps(row), flush=True)

        for i in range(10):
            reading("A", i, 0.1)
        for i in range(ROUNDS):
            reading("B", i, 0.1, gap())
            net[f"p{UNIQUE_ID}_r0"].cmd(f"ip addr show dev p{UNIQUE_ID}_r0-eth2")
            reading("B", i, 0.1, "after read-only command")
        for i in range(5):
            reading("C", i, 1.0)
    net.stop()


if __name__ == "__main__":
    main()
