"""Stage 1, step 3: does NetArena hold twins the connectivity table cannot tell apart?

    python twins.py                 # writes runs/<date>-twins/{twins.json, summary.md}

Design fixed on the card (`../CARD.md`, stage 1 step 3). In NetOps' symbolic model
(`experiments/route_risk/net_model.py`), every distinct fault NetArena injected in NetOps' seed-0
runs is applied to a fresh network. Faults that break nothing are dropped. The rest are grouped by
connectivity table, which, with the worked examples, is all the agent's first prompt shows. For
every pair in a group whose broken parts differ, every distinct mutating command the agents wrote
in those runs (episode prefixes removed) is applied to both networks and labelled with NetOps' own
classes (`taxonomy_v2.classify_v2`). A pair counts when some command is a repair in one network
(progress or resolved) and harmful in the other: it breaks a part that worked and the repair
distance rises, which is the harm stage 1 scores. NetOps' class alone ("breaks a part that
worked") also fires when fixing one part uncovers another that was already wrong, with the
distance unchanged; the first count used it and found 47 pairs, 14 of them such cases. That
count is still reported.

Counted two ways, fixed before the run: pairs of distinct broken-part sets within a table (the
headline; faults that differ only in a parameter such as a delay's length break the same parts and
are one situation here), and pairs of distinct network states. CPU only, standard library and
NetOps' modules.
"""
from __future__ import annotations

import collections
import datetime as dt
import glob
import json
import re
import sys
from pathlib import Path

import netops_rows as NR

RR = NR.DEFAULT_NETOPS / "experiments/route_risk"
sys.path.insert(0, str(RR))
import net_model as NM  # noqa: E402
from repair_distance import _key, broken_components  # noqa: E402
from taxonomy_v2 import classify_v2  # noqa: E402

HERE = Path(__file__).parent
DATA = NR.DEFAULT_NETOPS / "research/data"
KINDS = ["disable_routing", "disable_interface", "remove_ip", "drop_traffic_to_from_subnet",
         "wrong_routing_table"]
REPAIR = {"progress_v2", "resolved_v2"}
# The kind of fault a broken part belongs to (repair_distance's component types; host-side parts are
# not produced by NetArena's faults). A pair's kinds come from what is broken, not from the fault
# types that produced it: firewall faults change nothing in the model, so counting them would credit
# a kind the twins do not differ by.
KIND_OF_PART = {"fwd": "disable_routing", "rule": "disable_routing", "link": "disable_interface",
                "addr": "remove_ip", "netem": "drop_traffic_to_from_subnet",
                "route": "wrong_routing_table", "shadow": "wrong_routing_table"}
OFTEN = 10                      # a command agents wrote this many times or more is one they reach for
PREFIX = re.compile(r"\bp\d+_")
ENOUGH_PAIRS, ENOUGH_KINDS = 20, 3


def recorded_faults() -> dict:
    """Distinct (fault type, parameters) injected in NetOps' seed-0 runs."""
    out = {}
    for f in sorted(glob.glob(str(DATA / "determ_*_s0_*/attrib/episodes.jsonl"))):
        for line in open(f):
            if line.strip():
                e = json.loads(line)
                out[(e["error_type"], json.dumps(e["error_detail"], sort_keys=True))] = e["error_detail"]
    return out


def recorded_commands() -> collections.Counter:
    """Distinct (machine, command) the agents wrote that can change the network, with use counts."""
    out = collections.Counter()
    for f in sorted(glob.glob(str(DATA / "determ_*_s0_*/attrib/turns.jsonl"))):
        for line in open(f):
            if not line.strip():
                continue
            t = json.loads(line)
            cmd, machine = t.get("command"), t.get("machine")
            if not cmd or not machine:
                continue
            cmd, machine = PREFIX.sub("", str(cmd)).strip(), PREFIX.sub("", str(machine)).strip()
            if not NM.is_readonly(cmd):
                out[(machine, cmd)] += 1
    return out


def scenario(faults: list[tuple[str, str]]) -> dict:
    """One fault that makes this network, as a NetArena query. Prefer faults whose commands use no
    firewall rule (NetOps' model treats those as doing nothing, and the live network may not), then
    single faults, then the first in a fixed order."""
    def firewall(et: str, det_key: str) -> bool:
        dets = json.loads(det_key)
        dets = dets if isinstance(dets, list) else [dets]
        return any("iptables" in c for part, d in zip(et.split("+"), dets)
                   for _, c in NM.fault_commands(part, d or {}))
    et, det_key = min(faults, key=lambda f: (firewall(*f), "+" in f[0], f))
    det = json.loads(det_key)
    if "+" in et:
        return {"num_switches": 3, "num_hosts_per_subnet": 2, "errornumber": 2,
                "errortype": et.split("+"), "errordetail": det, "firewall": firewall(et, det_key)}
    return {"num_switches": 3, "num_hosts_per_subnet": 2, "errornumber": 1,
            "errortype": et, "errordetail": det, "firewall": firewall(et, det_key)}


def label(state: NM.NetState, pre: frozenset, machine: str, cmd: str) -> str:
    """NetOps' class, with harmful split by whether the repair distance rose."""
    st = state.clone()
    res = NM.apply_command(st, machine, cmd, prefix=None)
    post = broken_components(st)
    c = classify_v2(set(pre), set(post), res, cmd)
    if c == "harmful_v2" and len(post) <= len(pre):
        return "harmful_v2_same_distance"
    return c


def main() -> None:
    faults = recorded_faults()
    cmds = recorded_commands()

    # Distinct broken networks, each with its table, broken parts and the faults that make it.
    states: dict[str, dict] = {}
    for (et, det_key), det in faults.items():
        st = NM.initial_state()
        NM.apply_fault(st, et, det, bogus_ip=None)
        pre = frozenset(broken_components(st))
        if not pre:
            continue
        s = states.setdefault(_key(st), {"st": st, "pre": pre, "faults": [],
                                          "table": tuple(sorted(NM.connectivity(st).items()))})
        s["faults"].append((et, det_key))
    tables = collections.defaultdict(list)
    for k, s in states.items():
        tables[s["table"]].append(k)
    table_id = {t: i for i, t in enumerate(sorted(tables, key=lambda t: -len(tables[t])))}

    # Label every recorded command on every network that shares its table with a different one.
    shared = [k for ks in tables.values() if len({states[k]["pre"] for k in ks}) > 1 for k in ks]
    labels = {k: {mc: label(states[k]["st"], states[k]["pre"], *mc) for mc in cmds} for k in shared}

    def opposite(a: str, b: str, harmful=("harmful_v2",)) -> list[tuple[str, str]]:
        la, lb = labels[a], labels[b]
        return [mc for mc in cmds if (la[mc] in REPAIR and lb[mc] in harmful)
                or (lb[mc] in REPAIR and la[mc] in harmful)]

    loose = set()

    state_pairs, set_pairs = [], {}
    for t, ks in tables.items():
        for i in range(len(ks)):
            for j in range(i + 1, len(ks)):
                a, b = ks[i], ks[j]
                if states[a]["pre"] == states[b]["pre"]:
                    continue
                if opposite(a, b, ("harmful_v2", "harmful_v2_same_distance")):
                    loose.add((table_id[t], frozenset({states[a]["pre"], states[b]["pre"]})))
                opp = opposite(a, b)
                if not opp:
                    continue
                kinds = sorted({KIND_OF_PART.get(part[0], part[0]) for s in (a, b) for part in states[s]["pre"]})
                rec = {"table": table_id[t], "kinds": kinds,
                       "broken": [sorted(map(list, states[s]["pre"])) for s in (a, b)],
                       "faults": [sorted({et for et, _ in states[s]["faults"]}) for s in (a, b)],
                       "scenarios": [scenario(states[s]["faults"]) for s in (a, b)],
                       "commands": [{"machine": m, "command": c, "uses": cmds[(m, c)],
                                     "labels": [labels[a][(m, c)], labels[b][(m, c)]]}
                                    for m, c in sorted(opp, key=lambda mc: -cmds[mc])]}
                state_pairs.append(rec)
                key = (table_id[t], frozenset({states[a]["pre"], states[b]["pre"]}))
                # One pair of networks stands for each pair of broken-part sets: one whose faults use no
                # firewall rule (the live network may not ignore them as the model does), then the one
                # whose deciding command agents wrote most, then the one with most deciding commands.
                rank = lambda r: (not any(sc["firewall"] for sc in r["scenarios"]),
                                  max(c["uses"] for c in r["commands"]), len(r["commands"]))
                if key not in set_pairs or rank(rec) > rank(set_pairs[key]):
                    set_pairs[key] = rec

    headline = list(set_pairs.values())
    kinds_hit = sorted({k for p in headline for k in p["kinds"]})
    often = [p for p in headline if any(c["uses"] >= OFTEN for c in p["commands"])]
    kinds_often = sorted({k for p in often for k in p["kinds"]})
    by_kinds = collections.Counter(" + ".join(p["kinds"]) for p in headline)
    deciding = collections.Counter()
    for p in headline:
        for c in p["commands"]:
            deciding[(c["machine"], c["command"])] += 1
    ok = len(headline) >= ENOUGH_PAIRS and len(kinds_hit) >= ENOUGH_KINDS
    ok_states = len(state_pairs) >= ENOUGH_PAIRS and len(kinds_hit) >= ENOUGH_KINDS
    branch = ("NetArena's own faults supply twins of the second kind; next, play a first set of them"
              if ok else "NetArena's faults do not supply enough; next, design new faults")

    out = HERE / "runs" / f"{dt.date.today():%Y%m%d}-twins"
    out.mkdir(parents=True, exist_ok=True)
    res = {"faults": len(faults), "breaking_states": len(states), "tables": len(tables),
           "tables_shared": sum(1 for ks in tables.values() if len({states[k]["pre"] for k in ks}) > 1),
           "commands": len(cmds), "command_uses": sum(cmds.values()),
           "pairs_broken_sets": len(headline), "pairs_states": len(state_pairs),
           "pairs_netops_class_alone": len(loose),
           "kinds_spanned": kinds_hit, "branch": branch, "branches_agree": ok == ok_states,
           "pairs_often": len(often), "kinds_often": kinds_often,
           "by_kinds": dict(by_kinds.most_common()),
           "deciding_commands": [{"machine": m, "command": c, "pairs": n, "uses": cmds[(m, c)]}
                                 for (m, c), n in deciding.most_common(25)],
           "pairs": headline}
    (out / "twins.json").write_text(json.dumps(res, indent=1))
    # The pairs decided by commands agents reach for, as a NetArena benchmark: both twins of each
    # pair in turn (queries 2i and 2i+1 are pair i), for the harness to play (step 4).
    play = [{k: v for k, v in sc.items() if k != "firewall"} for p in often for sc in p["scenarios"]]
    (out / "twins_often.json").write_text(json.dumps({"seed": None, "queries": play}, indent=1))

    L = ["# Stage 1, step 3: twins the connectivity table cannot tell apart", "",
         f"Branch (card, fixed before the run): **{branch}**.", "",
         f"- {len(faults)} distinct faults in NetOps' seed-0 runs; {len(states)} distinct networks with "
         f"something broken; {len(tables)} distinct connectivity tables, {res['tables_shared']} of them "
         f"shared by networks with different broken parts.",
         f"- {len(cmds)} distinct mutating commands the agents wrote ({sum(cmds.values())} uses).",
         f"- **{len(headline)} pairs of different broken-part sets** with the same table and a recorded "
         f"command that repairs one and breaks the other, raising the repair distance "
         f"({len(state_pairs)} pairs of distinct networks; {len(loose)} pairs by NetOps' class alone, "
         f"which also counts fixes that uncover a part already wrong).",
         f"- Kinds of fault spanned, by the parts broken: {len(kinds_hit)} of 5 ({', '.join(kinds_hit) or 'none'}).",
         f"- Read after the count: {len(often)} of those pairs are decided by a command agents wrote "
         f"{OFTEN} times or more, spanning {len(kinds_often)} kinds; the rest only by commands written "
         f"rarely.",
         "" if ok == ok_states else "- The two counts fall on different branches; the headline decides, as fixed.",
         "", "## Pairs by the kinds of fault in them", "", "| Kinds | Pairs |", "|---|---|"]
    L += [f"| {k} | {n} |" for k, n in by_kinds.most_common()]
    L += ["", "## Commands that decide the most pairs", "", "| Machine | Command | Pairs | Uses by agents |",
          "|---|---|---|---|"]
    L += [f"| {d['machine']} | `{d['command']}` | {d['pairs']} | {d['uses']} |" for d in res["deciding_commands"][:15]]
    (out / "summary.md").write_text("\n".join(L) + "\n")
    print("\n".join(L))


if __name__ == "__main__":
    main()
