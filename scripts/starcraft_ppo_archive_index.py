"""Two predictable external receipt files per room, independent of directory listings."""
import fcntl
import json
import math
import os
from pathlib import Path
import tempfile


def room_directory(room):
    if not isinstance(room, str) or room in ("", ".", "..") or Path(room).name != room:
        raise ValueError("invalid room identifier")
    return Path("by-room", room)


def receipt_slots(archives, room):
    base = archives / room_directory(room)
    return [base / "latest-0.verified.json", base / "latest-1.verified.json"]


def archive_bucket(room, revision):
    if type(revision) is not int or revision < 1:
        raise ValueError("invalid archive revision")
    block = (revision - 1) // 8
    return room_directory(room) / f"block-{block // 16:04d}" / f"steps-{block * 8 + 1:06d}"


def archive_relative_path(record):
    name = record.get("file")
    if not isinstance(name, str) or not name.endswith(".zip"):
        raise ValueError("invalid archive filename")
    file = Path(name)
    bucket = archive_bucket(record["room"], record["revision"])
    if name != file.name and name != str(bucket / file.name):
        raise ValueError("unexpected archive directory")
    return file


def read_slot(slot, room):
    with slot.open("rb") as stream:
        if hasattr(fcntl, "F_NOCACHE"):
            fcntl.fcntl(stream, fcntl.F_NOCACHE, 1)
        record = json.load(stream)
    if (not isinstance(record, dict) or record.get("room") != room
            or record.get("schema") != "starcraft_ppo_committed_room_backup_v1"
            or type(record.get("revision")) is not int or record["revision"] < 1
            or type(record.get("confirmedAt")) not in (int, float) or not math.isfinite(record["confirmedAt"])):
        raise ValueError("invalid room archive index receipt")
    archive_relative_path(record)
    return record


def receipt_order(record):
    return record["revision"], record["confirmedAt"]


def index_receipt(archives, record):
    room = record["room"]
    slots = receipt_slots(archives, room)
    slots[0].parent.mkdir(parents=True, exist_ok=True)
    available = []
    already_indexed = False
    for slot in slots:
        try:
            previous = read_slot(slot, room)
        except (OSError, ValueError):
            available.append(((-1, 0), slot))
            continue
        if previous["revision"] > record["revision"]:
            raise ValueError("external archive index is ahead of this room")
        if previous["revision"] == record["revision"] and previous.get("receiptHash") != record["receiptHash"]:
            raise ValueError("external archive index contains a different signed action")
        if previous == record:
            already_indexed = True
        available.append((receipt_order(previous), slot))
    if already_indexed:
        return
    _, target = min(available)
    fd, name = tempfile.mkstemp(dir=target.parent)
    temporary = Path(name)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            json.dump(record, stream, ensure_ascii=False, separators=(",", ":"))
            stream.write("\n")
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, target)
    finally:
        temporary.unlink(missing_ok=True)
    if read_slot(target, room) != record:
        raise OSError("external room archive index failed readback")
