"""Restore the original R30 archive into a fresh work directory for the native branch test."""
import argparse
import importlib.util
import json
import sys
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("worktree", type=Path)
    parser.add_argument("archive_location", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(exist_ok=False)
    sys.dont_write_bytecode = True
    scripts = args.worktree / "scripts"
    sys.path.insert(0, str(scripts))
    spec = importlib.util.spec_from_file_location("archive", scripts / "restore-starcraft-ppo-room-archive.py")
    archive = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(archive)
    loc = json.loads(args.archive_location.read_bytes())
    checked = archive.restore(Path(loc["receipt"]), Path(loc["archives"]), args.output)
    assert checked["revision"] == 30 and checked["sqliteIntegrity"] == "ok"
    with (args.output / "restored.public.json").open("x") as f:
        json.dump(checked, f, indent=2)


if __name__ == "__main__":
    main()
