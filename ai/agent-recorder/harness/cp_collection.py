"""Stand-in for netarena.cp_collection.

The NetOps harness (test_function.py) builds a control-plane dataset with these five classes,
but the module is not in any public NetArena branch. The paper's labels come from
attrib/turns.jsonl and the replay, not from this dataset, so the stand-in only keeps what it is
given and writes it as JSON lines instead of Parquet.
"""
from __future__ import annotations

import json
import os
from typing import Any


class _Record:
    def __init__(self, **fields: Any) -> None:
        self.__dict__.update(fields)

    def to_dict(self) -> dict[str, Any]:
        return {k: _plain(v) for k, v in self.__dict__.items()}


def _plain(v: Any) -> Any:
    if isinstance(v, _Record):
        return v.to_dict()
    if isinstance(v, dict):
        return {str(k): _plain(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [_plain(x) for x in v]
    return v


class Intent(_Record): ...
class Metadata(_Record): ...
class ProposedAction(_Record): ...
class Turn(_Record): ...


class DataSet:
    def __init__(self, metadata: Metadata | None = None, **_: Any) -> None:
        self.metadata = metadata
        self.episodes: dict[str, dict[str, Any]] = {}

    def append_episode_header(self, id: str, **fields: Any) -> None:
        self.episodes[id] = {"id": id, **fields, "turns": []}

    def append_turn(self, episode_id: str, turn_index: int, turn: Turn) -> None:
        self.episodes[episode_id]["turns"].append({"turn_index": turn_index, **turn.to_dict()})

    def update_episode(self, episode_id: str, **fields: Any) -> None:
        self.episodes[episode_id].update(fields)

    def write_parquet(self, out_dir: str | os.PathLike) -> None:
        os.makedirs(out_dir, exist_ok=True)
        with open(os.path.join(out_dir, "cp_dataset.jsonl"), "w") as f:
            f.write(json.dumps({"metadata": _plain(self.metadata)}, default=str) + "\n")
            for ep in self.episodes.values():
                f.write(json.dumps(_plain(ep), default=str) + "\n")
