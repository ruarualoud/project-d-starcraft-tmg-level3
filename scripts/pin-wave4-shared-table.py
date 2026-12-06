"""Publish a verified Expo export and its battlefield media for read-only consumers."""
import argparse
import fcntl
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "build/wave4-web/fixed-builds"


def fingerprint(folder):
    result = {}
    for base, directories, files in os.walk(folder):
        for name in sorted(directories + files):
            path = Path(base, name)
            if path.is_symlink() or path.stat().st_dev != folder.stat().st_dev:
                raise ValueError(f"Unexpected linked or mounted input: {path}")
        for name in sorted(files):
            path = Path(base, name)
            with path.open("rb") as stream:
                digest = hashlib.sha256()
                for chunk in iter(lambda: stream.read(1 << 20), b""):
                    digest.update(chunk)
            result[path.relative_to(folder).as_posix()] = digest.hexdigest()
    return result


def publish(export, media):
    files = fingerprint(export)
    if "index.html" not in files:
        raise ValueError("Expo index.html missing")
    media_files = {"assets/client/" + name: digest for name, digest in fingerprint(media).items()}
    if files.keys() & media_files.keys():
        raise ValueError("Ambiguous client asset namespace")
    files.update(media_files)
    # Expo single-page exports use the same document for every route. Both hosts
    # also accept static exports, where room/[roomId].html is a required entry.
    for route in ("room/[roomId].html", "match.html"):
        files.setdefault(route, files["index.html"])
    key = hashlib.sha256(json.dumps(files, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()
    CACHE.mkdir(parents=True, exist_ok=True)
    with (CACHE / ".publish.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        final = CACHE / key
        if final.exists():
            if fingerprint(final / "web") != files:
                raise ValueError("Published resource digest mismatch")
            return final
        with tempfile.TemporaryDirectory(prefix=".publish-", dir=CACHE) as workspace:
            stage = Path(workspace, "artifact")
            stage.mkdir()
            web = stage / "web"
            subprocess.run(["cp", "-cR", export, web], check=True)
            (web / "assets").mkdir(exist_ok=True)
            subprocess.run(["cp", "-cR", media, web / "assets/client"], check=True)
            for route in ("room/[roomId].html", "match.html"):
                dest = web / route
                if not dest.exists():
                    dest.parent.mkdir(exist_ok=True)
                    os.link(web / "index.html", dest)
            if fingerprint(web) != files:
                raise ValueError("Copied export or media changed")
            (stage / "manifest.json").write_text(json.dumps(files, sort_keys=True, indent=2) + "\n")
            for path in stage.rglob("*"):
                path.chmod(0o555 if path.is_dir() else 0o444)
            stage.chmod(0o555)
            stage.rename(final)
        return final


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path)
    parser.add_argument("media", type=Path)
    args = parser.parse_args()
    print(publish(args.export, args.media))
