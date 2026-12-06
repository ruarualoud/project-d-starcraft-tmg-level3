"""Restore a checked per-room backup into a new directory and verify its signed head."""
import argparse
import errno
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import tempfile
import zipfile
import zlib
from starcraft_ppo_archive_index import archive_relative_path, read_slot, receipt_order, receipt_slots, room_directory


def restore(receipt_file, archives, output):
    return restore_record(json.loads(receipt_file.read_bytes()), archives, output)


def restore_record(receipt, archives, output):
    parent = Path(tempfile.mkdtemp(prefix="restored-room-", dir=output))
    try:
        return restore_into(receipt, archives, parent)
    except BaseException:
        shutil.rmtree(parent)
        raise


def restore_into(receipt, archives, parent):
    room = receipt["room"]
    archive = archives / archive_relative_path(receipt)
    with archive.open("rb") as stream:
        if hasattr(fcntl, "F_NOCACHE"):
            fcntl.fcntl(stream, fcntl.F_NOCACHE, 1)
        if hashlib.file_digest(stream, "sha256").hexdigest() != receipt["sha256"]:
            raise ValueError("backup differs from its readback receipt")
    with zipfile.ZipFile(archive) as zipped:
        manifest = json.loads(zipped.read("backup.public.json"))
        if manifest["schema"] != "starcraft_ppo_committed_room_backup_v1":
            raise ValueError("unknown backup format")
        for key in ("room", "job", "revision", "receiptHash", "stateHash"):
            if manifest[key] != receipt[key]:
                raise ValueError("backup identity mismatch: " + key)
        members = manifest["membersSha256"]
        needed = {"room.sqlite", "samples.ndjson", "scope.json", "authority.json", "runtime.json",
                  "behavior-checkpoint.json", "roster-pair.json", room + ".seats.private.json"}
        if set(members) not in (needed, needed | {"full-match-scope-approval.json"}):
            raise ValueError("unexpected backup members")
        if sorted(zipped.namelist()) != sorted([*members, "backup.public.json"]):
            raise ValueError("unexpected or duplicate archive entry")
        source = parent / room
        source.mkdir(mode=0o700)
        for name, expected in members.items():
            digest = hashlib.sha256()
            with zipped.open(name) as src, (source / name).open("xb") as dest:
                for block in iter(lambda: src.read(1024 * 1024), b""):
                    digest.update(block)
                    dest.write(block)
                dest.flush()
                os.fsync(dest.fileno())
            if digest.hexdigest() != expected:
                raise ValueError("member checksum mismatch: " + name)
    db = sqlite3.connect((source / "room.sqlite").resolve().as_uri() + "?mode=ro&immutable=1",uri=True)
    try:
        if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise ValueError("restored database integrity check failed")
        if db.execute("PRAGMA foreign_key_check").fetchone():
            raise ValueError("restored foreign keys failed")
        if db.execute("SELECT room_id,state_revision FROM sc_rooms").fetchall() != [(room, manifest["revision"])]:
            raise ValueError("restored room identity or revision differs")
        previous = head = None
        count = 0
        with (source / "samples.ndjson").open("rb") as samples:
            for (raw,) in db.execute("SELECT payload_json FROM sc_public_journal WHERE room_id=? ORDER BY sequence",(room,)):
                entry = json.loads(raw)
                if entry["type"] != "accepted_transition":
                    continue
                step, signed = json.loads(samples.readline()), entry["payload"]
                if (step["stateRevision"] != count or signed["roomId"] != room
                        or signed["preStateRevision"] != count or signed["postStateRevision"] != count + 1
                        or signed["preStateHash"] != step["stateHash"] or step["legalSpaceHash"] != signed["legalSpaceHash"]
                        or previous is not None and previous != signed["preStateHash"]):
                    raise ValueError("restored step does not match the signed receipt")
                previous = signed["postStateHash"]
                head = signed["journalHash"]
                count += 1
            if samples.read(1) or not count or count != manifest["revision"] or previous != manifest["stateHash"] or head != manifest["receiptHash"]:
                raise ValueError("restored head differs from confirmed backup")
    finally:
        db.close()
    proof = {"room":room, "revision":count, "restoredRoom":str(source),"archiveSha256":receipt["sha256"],
             "sqliteIntegrity":"ok","sampleReceiptLinks":count,"stateHash":previous,"receiptHash":head,"trainingTruth":False}
    (parent / "verification.public.json").write_text(json.dumps(proof,indent=2)+"\n")
    return proof


def receipt_groups(archives, room):
    yield None, receipt_slots(archives, room)
    # Use predictable slot paths first. Only a failed lookup needs to enumerate receipts.
    directory = archives / room_directory(room)
    name = re.compile(re.escape(room) + r"-r([0-9]+)-[^/]+\.zip\.verified\.json")
    by_revision = {}
    for paths in (directory.glob("block-*/steps-*/*.zip.verified.json"), archives.glob("*.zip.verified.json")):
        for path in paths:
            match = name.fullmatch(path.name)
            if match:
                by_revision.setdefault(int(match[1]), []).append(path)
    for revision in sorted(by_revision, reverse=True):
        yield revision, by_revision[revision]


def restore_latest(room, archives, output):
    rejected, tried = [], set()
    for revision, paths in receipt_groups(archives, room):
        candidates = []
        for path in paths:
            try:
                record = read_slot(path, room)
                if revision is not None and (record["revision"] != revision
                        or path != archives / (record["file"] + ".verified.json")):
                    raise ValueError("receipt does not identify its archive")
                candidates.append(record)
            except FileNotFoundError:
                continue
            except (OSError, ValueError, KeyError, TypeError) as error:
                rejected.append({"slot": path.name, "error": str(error)})
        for record in sorted(candidates, key=receipt_order, reverse=True):
            identity = json.dumps(record, sort_keys=True)
            if identity in tried:
                continue
            tried.add(identity)
            try:
                proof = restore_record(record, archives, output)
            except (OSError, ValueError, KeyError, TypeError, EOFError, zlib.error, sqlite3.Error, zipfile.BadZipFile) as error:
                if isinstance(error, OSError) and error.errno in (errno.ENOSPC, errno.EDQUOT):
                    raise
                rejected.append({"revision": record["revision"], "error": str(error)})
                continue
            return {**proof, "indexedRoom": room, "rejected": rejected,
                    "recoverySource": "recent_index" if revision is None else "archive_receipt"}
    raise ValueError(f"no recoverable backup for {room}: {rejected}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--latest-room", help="look up this room directly on the archive volume")
    parser.add_argument("receipt", type=Path, nargs="?")
    parser.add_argument("archives", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    if bool(args.receipt) == bool(args.latest_room):
        parser.error("supply a receipt file or --latest-room ROOM")
    result = (restore_latest(args.latest_room, args.archives, args.output) if args.latest_room
              else restore(args.receipt, args.archives, args.output))
    print(json.dumps(result))
