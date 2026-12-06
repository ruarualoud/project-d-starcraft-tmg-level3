"""Mirror committed local engineering rooms to immutable, independently readable ZIP files."""
import argparse
import contextlib
import errno
import fcntl
import hashlib
import json
import os
from pathlib import Path
import sqlite3
import tempfile
import time
import traceback
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4
import zipfile
from starcraft_ppo_archive_index import archive_bucket, archive_relative_path, index_receipt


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


def publish_receipt(destination, record):
    archive = destination / archive_relative_path(record)
    path = archive.with_name(archive.name + ".verified.json")
    expected = json_bytes(record)
    try:
        with path.open("xb") as stream:
            stream.write(expected)
            stream.flush()
            os.fsync(stream.fileno())
    except FileExistsError:
        pass
    if file_hash(path, uncached=True) != hashlib.sha256(expected).hexdigest():
        raise OSError("external transfer receipt failed readback")
    if archive.parent != destination and not {archive.name, path.name}.issubset(os.listdir(archive.parent)):
        raise OSError("external archive or receipt missing from its directory listing")
    index_receipt(destination, record)


def open_readonly(path):
    return contextlib.closing(sqlite3.connect(path.as_uri() + "?mode=ro", uri=True, timeout=3))


def revision(db, room):
    row = db.execute("SELECT state_revision FROM sc_rooms WHERE room_id=?", (room,)).fetchone()
    if row is None:
        raise ValueError("room missing in database")
    return row[0]


def backup_committed(source, work):
    db_path = work / "room.sqlite"
    with open_readonly(source / "room.sqlite") as live:
        with contextlib.closing(sqlite3.connect(db_path)) as staged:
            live.backup(staged, pages=128, sleep=0.05)
            if staged.execute("PRAGMA journal_mode=DELETE").fetchone() != ("delete",):
                raise ValueError("staged SQLite backup still requires a WAL")
    with open_readonly(db_path) as staged:
        staged.execute("PRAGMA temp_store=MEMORY")
        if staged.execute("PRAGMA quick_check").fetchall() != [("ok",)]:
            raise ValueError("snapshot failed SQLite quick_check")
        head = revision(staged, source.name)
        if not head:
            raise ValueError("no committed action")
        signed = []
        for (payload,) in staged.execute(
            "SELECT payload_json FROM sc_public_journal WHERE room_id=? ORDER BY sequence", (source.name,)
        ):
            row = json.loads(payload)
            if row["type"] == "accepted_transition":
                signed.append(row["payload"])
    if len(signed) != head:
        raise ValueError("committed action count differs from public receipts")
    return signed


def committed_samples(source, signed):
    previous = signed[0]["preStateHash"]
    with (source / "samples.ndjson").open("rb") as live:
        for i, receipt in enumerate(signed):
            line = live.readline()
            if not line.endswith(b"\n"):
                raise ValueError("committed sample missing or incomplete")
            step = json.loads(line)
            if (receipt["roomId"] != source.name or step["stateRevision"] != i
                    or receipt["preStateRevision"] != i or receipt["postStateRevision"] != i + 1
                    or step["stateHash"] != previous or previous != receipt["preStateHash"]
                    or step["legalSpaceHash"] != receipt["legalSpaceHash"]):
                raise ValueError("signed action and sample disagree at revision " + str(i + 1))
            yield line
            previous = receipt["postStateHash"]


class ArchiveStream:
    """Hash the exact outgoing ZIP bytes, including its final directory."""

    def __init__(self, output):
        self.output = output
        self.digest = hashlib.sha256()
        self.size = 0

    def write(self, data):
        written = self.output.write(data)
        if written != len(data):
            raise OSError("short external archive write")
        self.digest.update(data)
        self.size += written
        return written

    def tell(self):
        return self.size

    def flush(self):
        self.output.flush()


def write_member(archive, name, chunks):
    digest = hashlib.sha256()
    with archive.open(name, "w") as output:
        for chunk in chunks:
            output.write(chunk)
            digest.update(chunk)
    return digest.hexdigest()


def publish(source, destination, local, acknowledged):
    # One local database snapshot at a time across the campaign's mirror workers.
    with (local.parent / "snapshot.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        return publish_snapshot(source, destination, local, acknowledged)


def publish_snapshot(source, destination, local, acknowledged):
    with tempfile.TemporaryDirectory(dir=local) as temporary:
        work = Path(temporary)
        signed = backup_committed(source, work)
        if acknowledged and signed[acknowledged["revision"] - 1]["journalHash"] != acknowledged["receiptHash"]:
            raise ValueError("source diverged from the last mirrored action")
        metadata = ["authority.json", "runtime.json", "scope.json", "roster-pair.json",
                    "behavior-checkpoint.json", source.name + ".seats.private.json"]
        if (source / "full-match-scope-approval.json").is_file():
            metadata.append("full-match-scope-approval.json")
        files = {name: source / name for name in metadata}
        files["room.sqlite"] = work / "room.sqlite"
        manifest = {"schema": "starcraft_ppo_committed_room_backup_v1", "room": source.name,
                    "job": source.parent.name, "revision": len(signed), "stateHash": signed[-1]["postStateHash"],
                    "receiptHash": signed[-1]["journalHash"], "trainingTruth": False}
        bucket = destination / archive_bucket(source.name, len(signed))
        bucket.mkdir(parents=True, exist_ok=True)
        target = bucket / (source.name + "-r" + str(len(signed)).zfill(6) + "-" + uuid4().hex + ".zip")
        with target.open("xb") as out:
            stream = ArchiveStream(out)
            with zipfile.ZipFile(stream, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=1) as archive:
                digests = {}
                for name, path in files.items():
                    with path.open("rb") as src:
                        digests[name] = write_member(archive, name, iter(lambda: src.read(1024 * 1024), b""))
                digests["samples.ndjson"] = write_member(archive, "samples.ndjson", committed_samples(source, signed))
                archive.writestr("backup.public.json", json_bytes({**manifest, "membersSha256": digests}))
            out.flush()
            os.fsync(out.fileno())
            if hasattr(fcntl, "F_FULLFSYNC"):
                try:
                    fcntl.fcntl(out, fcntl.F_FULLFSYNC)
                except OSError as error:
                    if error.errno not in (errno.ENOTSUP, errno.EINVAL, errno.ENOTTY):
                        raise
        local_hash = stream.digest.hexdigest()
        if target.stat().st_size != stream.size or file_hash(target, uncached=True) != local_hash:
            raise OSError("external readback checksum differs")
        record = {**manifest, "file": str(target.relative_to(destination)), "sha256": local_hash, "bytes": stream.size,
                  "confirmedAt": time.time()}
        publish_receipt(destination, record)
        return record


def watch(source, destination, local, once, collector=None):
    source = source.resolve(strict=True)
    local.mkdir(exist_ok=True, parents=True)
    lock = (local / "worker.lock").open("a")
    fcntl.flock(lock, fcntl.LOCK_EX)
    cursor = local / "confirmed.public.json"
    status = local / "transfer.public.json"
    confirmed = json.loads(cursor.read_bytes()) if cursor.exists() else None
    retrying = status.exists() and json.loads(status.read_bytes()).get("status") == "retrying"
    last_audit = 0
    delay = 1
    while True:
        try:
            if destination.stat().st_dev == source.stat().st_dev:
                raise ValueError("archive must reside on the external filesystem")
            with open_readonly(source / "room.sqlite") as live:
                head = revision(live, source.name)
            if confirmed and head < confirmed["revision"]:
                raise ValueError("local committed revision moved backwards")
            repair = False
            if confirmed and (last_audit == 0 or time.monotonic() - last_audit >= 300):
                try:
                    repair = file_hash(destination / archive_relative_path(confirmed), uncached=True) != confirmed["sha256"]
                    if not repair:
                        publish_receipt(destination, confirmed)
                except OSError:
                    repair = True
                last_audit = time.monotonic()
            if head and (not confirmed or head > confirmed["revision"] or repair):
                result = publish(source, destination, local, confirmed)
                write_local(cursor, result)
                confirmed = result
                last_audit = time.monotonic()
                write_local(status, {"status":"verified", "revision":result["revision"]})
                print(json.dumps({"room":source.name,"mirrored":result["revision"]}), flush=True)
            elif confirmed and retrying:
                write_local(status, {"status":"verified", "revision":confirmed["revision"]})
            retrying = False
            if collector:
                try:
                    os.kill(collector, 0)
                except ProcessLookupError:
                    # A commit can land after the snapshot but before the collector exits.
                    with open_readonly(source / "room.sqlite") as live:
                        final_head = revision(live, source.name)
                    if final_head == (confirmed["revision"] if confirmed else 0):
                        return
            delay = 1
        except (OSError, sqlite3.Error, ValueError, IndexError, KeyError, zipfile.BadZipFile) as error:
            last_audit = 0
            retrying = True
            where = traceback.extract_tb(error.__traceback__)[-1]
            write_local(status, {"status":"retrying","confirmed":confirmed["revision"] if confirmed else 0,
                                 "error":str(error),"operation":where.name,"line":where.lineno,
                                 "sqliteCode":getattr(error,"sqlite_errorcode",None),"at":time.time()})
            if once:
                raise
            delay = min(30, 2 * delay)
        if once:
            return
        time.sleep(delay)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--destination", required=True, type=Path)
    parser.add_argument("--state", required=True, type=Path)
    parser.add_argument("--once", action="store_true")
    parser.add_argument("--collector", type=int)
    parser.add_argument("rooms", nargs="+", type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    with ThreadPoolExecutor(max_workers=len(args.rooms)) as workers:
        tasks = [workers.submit(watch, room, args.destination, args.state / room.name, args.once, args.collector)
                 for room in args.rooms]
        for task in tasks:
            task.result()
