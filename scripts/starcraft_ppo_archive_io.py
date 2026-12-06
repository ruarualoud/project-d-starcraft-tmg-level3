"""Integrity checks and atomic local receipts for StarCraft archive workers."""
import fcntl
import hashlib
import json
import os
from pathlib import Path
import tempfile


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n").encode()


def file_hash(path, uncached=False):
    with path.open("rb") as stream:
        if uncached and hasattr(fcntl, "F_NOCACHE"):
            fcntl.fcntl(stream, fcntl.F_NOCACHE, 1)
        return hashlib.file_digest(stream, "sha256").hexdigest()


def write_local(path, value):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        temp = Path(handle.name)
        handle.write(json_bytes(value))
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(temp, path)
