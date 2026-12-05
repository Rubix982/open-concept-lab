"""Experiment 0: recompute the published held-out comparisons and what they can support.

    .venv/bin/python -I scripts/e0_published_numbers.py results/e0_published_numbers.json

Inputs are the numbers printed in the recipe README and the UltraCyber dataset card (figure assets/dual-model-and-lift.png):
attempts passed by the base model and by checkpoint 24, and tasks gained / lost. The package-repair row is not
printed; it is the dev_100 total minus the two printed slices.

For each row: the exact two-sided sign test (McNemar on the discordant tasks) and a 95% Wilson interval on each pass
rate. Also: the fewest gained tasks, with none lost, that would reach p < 0.05.
"""

import json
import math
import pathlib
import sys

ROWS = [
    # name, attempts, base passed, step-24 passed, tasks gained, tasks lost, source
    ("CWE-bench 2.0.1 sample (25 tasks)", 50, 2, 6, 4, 0, "README"),
    ("UltraCyber dev_100 (100 tasks)", 200, 105, 123, 17, 5, "README"),
    ("dev_100 repository patches (39)", 78, 51, 62, 6, 0, "card figure"),
    ("dev_100 crash reproduction (36, not trained on)", 72, 18, 29, 8, 1, "card figure"),
]


def sign_p(gained, lost):
    n = gained + lost
    if n == 0:
        return 1.0
    k = min(gained, lost)
    tail = sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n
    return min(1.0, 2 * tail)


def wilson(k, n, z=1.959964):
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return round(c - h, 3), round(c + h, 3)


def main(out):
    rows = [list(r) for r in ROWS]
    total = rows[1]
    pkg = ["dev_100 package repairs (25) [derived]", 50,
           total[2] - rows[2][2] - rows[3][2], total[3] - rows[2][3] - rows[3][3],
           total[4] - rows[2][4] - rows[3][4], total[5] - rows[2][5] - rows[3][5], "derived: total minus slices"]
    rows.append(pkg)
    res = []
    for name, n, b, t, g, l, src in rows:
        res.append({"row": name, "attempts": n, "base": b, "step24": t, "base_rate": round(b / n, 3),
                    "step24_rate": round(t / n, 3), "base_95ci": wilson(b, n), "step24_95ci": wilson(t, n),
                    "gained": g, "lost": l, "sign_test_p": round(sign_p(g, l), 4), "source": src})
    min_gain = next(g for g in range(1, 50) if sign_p(g, 0) < 0.05)
    out_d = {"rows": res, "fewest_gained_with_none_lost_for_p_below_0.05": min_gain}
    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
    pathlib.Path(out).write_text(json.dumps(out_d, indent=1))
    for r in res:
        print(f"{r['row']:<52} {r['base']:>3}/{r['attempts']:<3} -> {r['step24']:>3}/{r['attempts']:<3} "
              f"+{r['gained']}/-{r['lost']}  p={r['sign_test_p']:<7} base CI {r['base_95ci']}  step24 CI {r['step24_95ci']}")
    print("fewest gained tasks (none lost) for p < 0.05:", min_gain)


if __name__ == "__main__":
    main(sys.argv[1])
