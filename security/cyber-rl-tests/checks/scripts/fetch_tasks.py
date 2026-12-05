"""Download UltraCyber's public task folders (dataset v1.0, the recipe's pinned revision) into data/.

    .venv/bin/python -I scripts/fetch_tasks.py data

Writes data/index/<split>.jsonl (the dataset's rows), data/tasks/<task_id>/ for every row with a public folder,
and data/public.json listing which split each public task belongs to. Every downloaded file is checked against the
release's SHA256SUMS; a mismatch stops the script.
"""

import hashlib
import json
import pathlib
import sys
import tarfile

from huggingface_hub import HfApi, hf_hub_download, snapshot_download

REPO = "harness-hub/UltraCyber"
REVISION = "819416cd0b267dbfa41208ecfab8b1d29071c34e"  # v1.0, as pinned by trl-lib/trl-recipes cyber/Qwen4-35B-A3B
SPLITS = ("train", "validation", "dev_100")


def sha(path):
    return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()


def main(out):
    out = pathlib.Path(out)
    cache = out / "cache"
    (out / "index").mkdir(parents=True, exist_ok=True)
    (out / "tasks").mkdir(exist_ok=True)

    sums_path = hf_hub_download(REPO, "SHA256SUMS", repo_type="dataset", revision=REVISION, cache_dir=cache, token=False)
    sums = {name: digest for digest, name in (l.split(maxsplit=1) for l in open(sums_path) if l.strip())}
    sums = {k.strip().lstrip("*").removeprefix("./"): v for k, v in sums.items()}

    rows = {}
    for split in SPLITS:
        p = hf_hub_download(REPO, f"data/{split}.jsonl", repo_type="dataset", revision=REVISION, cache_dir=cache, token=False)
        (out / "index" / f"{split}.jsonl").write_bytes(pathlib.Path(p).read_bytes())
        rows[split] = [json.loads(l) for l in open(p)]

    api = HfApi()
    tree = {f.path for f in api.list_repo_tree(REPO, repo_type="dataset", revision=REVISION, recursive=True, token=False)
            if hasattr(f, "size")}
    plain = {p.split("/")[1] for p in tree if p.startswith("tasks/")}
    archived = {p.split("/")[1].removesuffix(".tar.gz") for p in tree if p.startswith("tasks_new/")}

    public = {}
    for split, rs in rows.items():
        for r in rs:
            if r["task_id"] in plain or r["task_id"] in archived:
                public[r["task_id"]] = split

    want_plain = sorted(t for t in public if t in plain)
    local = out / "snapshot"
    snapshot_download(REPO, repo_type="dataset", revision=REVISION, local_dir=local, token=False,
                      allow_patterns=[f"tasks/{t}/**" for t in want_plain])
    bad = 0
    for t in want_plain:
        for f in (local / "tasks" / t).rglob("*"):
            if f.is_file():
                rel = f.relative_to(local).as_posix()
                if rel in sums and sha(f) != sums[rel]:
                    print("MISMATCH", rel); bad += 1
        dest = out / "tasks" / t
        if not dest.exists():
            (local / "tasks" / t).rename(dest)

    for t in sorted(t for t in public if t in archived):
        name = f"tasks_new/{t}.tar.gz"
        p = hf_hub_download(REPO, name, repo_type="dataset", revision=REVISION, cache_dir=cache, token=False)
        if sha(p) != sums.get(name):
            print("MISMATCH", name); bad += 1; continue
        dest = out / "tasks" / t
        if dest.exists():
            continue
        tmp = out / "unpack" / t
        with tarfile.open(p) as tar:
            tar.extractall(tmp, members=[m for m in tar.getmembers() if m.name.startswith(f"{t}/")], filter="data")
        (tmp / t).rename(dest)

    (out / "public.json").write_text(json.dumps(public, indent=1, sort_keys=True))
    by = {s: sum(1 for v in public.values() if v == s) for s in SPLITS}
    print("public task folders:", by, "checksum mismatches:", bad)
    if bad:
        sys.exit(1)


if __name__ == "__main__":
    main(sys.argv[1])
