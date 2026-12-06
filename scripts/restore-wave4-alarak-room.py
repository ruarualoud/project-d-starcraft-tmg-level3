"""Restore the accepted, checkpointed v31 Standard Web room into a new private directory."""
import argparse
import hashlib
import json
from pathlib import Path
import sqlite3
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "build/wave4-web"
ROOM = "product-wave4-pvp-4c5b3103-010e-4b78-87cd-2cd9c452dbf3"


def fingerprints(folder):
    result = {}
    for path in sorted(folder.rglob("*")):
        if path.is_symlink() or path.stat().st_dev != folder.stat().st_dev:
            raise ValueError(f"Unexpected linked or mounted source: {path}")
        if path.is_file():
            h = hashlib.sha256()
            with path.open("rb") as stream:
                for data in iter(lambda: stream.read(1 << 20), b""):
                    h.update(data)
            result[str(path.relative_to(folder))] = h.hexdigest()
    return result


def restore(web):
    pin = web.parent
    manifest = json.loads((pin / "manifest.json").read_text())
    pin_hash = hashlib.sha256(json.dumps(manifest, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()
    if web != BUILD / "fixed-builds" / pin_hash / "web" or fingerprints(web) != manifest:
        raise ValueError("Fixed build does not match its manifest")
    source = BUILD / "alarak-web-v31-final"
    room = source / "rooms" / ROOM
    if room.resolve() != room or (source / "lineups").resolve() != source / "lineups":
        raise ValueError("Unexpected source path")
    baseline = fingerprints(room)
    if any(name.endswith(("-wal", "-journal")) for name in baseline):
        raise ValueError("Expected the frozen acceptance database without a transaction sidecar")
    lineups = fingerprints(source / "lineups")
    run = Path(tempfile.mkdtemp(prefix="restore-v31-", dir=BUILD))
    target = run / "rooms" / ROOM
    target.parent.mkdir()
    for original, copy in ((room, target), (source / "lineups", run / "lineups")):
        subprocess.run(["cp", "-cR", original, copy], check=True)
    if fingerprints(target) != baseline or fingerprints(room) != baseline:
        raise ValueError("Room bytes changed")
    if fingerprints(run / "lineups") != lineups or fingerprints(source / "lineups") != lineups:
        raise ValueError("Lineup bytes changed")
    connection = sqlite3.connect((target / "room.sqlite").as_uri() + "?mode=ro&immutable=1", uri=True)
    try:
        if connection.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise ValueError("Database integrity check failed")
        if connection.execute("SELECT room_id,state_revision FROM sc_rooms").fetchall() != [(ROOM, 0)]:
            raise ValueError("Wrong room or revision")
    finally:
        connection.close()
    (run / "restore-source.json").write_text(json.dumps(dict(roomId=ROOM, restored=str(target),
        source=str(room), buildSha256=pin_hash, build=str(web), sourceHashes=baseline), indent=2) + "\n")
    return run


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixed_web", type=Path)
    print(restore(parser.parse_args().fixed_web.absolute()))
