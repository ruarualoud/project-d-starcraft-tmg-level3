"""Exercise a final commit between a live backup and its collector's exit check."""
import argparse
import importlib.util
import json
import os
from pathlib import Path
import tempfile
from unittest.mock import patch
from starcraft_ppo_archive_index import index_receipt, receipt_slots


def load_script(name):
    path = Path(__file__).with_name(name + ".py")
    spec = importlib.util.spec_from_file_location(name.replace("-", "_"), path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def run(before, after, local, external):
    assert before.name == after.name and before != after
    mirror = load_script("mirror-starcraft-ppo-committed-rooms")
    restore = load_script("restore-starcraft-ppo-room-archive")
    with mirror.open_readonly(before / "room.sqlite") as db:
        first = mirror.revision(db, before.name)
    with mirror.open_readonly(after / "room.sqlite") as db:
        last = mirror.revision(db, after.name)
    assert last == first + 1
    work = Path(tempfile.mkdtemp(prefix="mirror-final-commit-", dir=local))
    archives = Path(tempfile.mkdtemp(prefix="mirror-final-commit-", dir=external))
    source = work / "source" / before.name
    source.mkdir(parents=True)
    for member in before.iterdir():
        if member.is_file():
            (source / member.name).symlink_to(member)
    cursor = work / "cursor" / "confirmed.public.json"
    observed = []
    records = []

    def collector_exited(pid, signal):
        assert pid == 12345 and signal == 0
        record = json.loads(cursor.read_bytes())
        observed.append(record["revision"])
        records.append(record)
        if len(observed) == 1:
            for name in ("samples.ndjson", "room.sqlite"):
                replacement = source / (name + ".next")
                replacement.symlink_to(after / name)
                os.replace(replacement, source / name)
        raise ProcessLookupError()

    with patch.object(mirror.os, "kill", collector_exited):
        mirror.watch(source, archives, cursor.parent, False, collector=12345)

    record = json.loads(cursor.read_bytes())
    assert record["revision"] == last, f"only {record['revision']} of {last} commits archived"
    with patch.object(mirror.os, "listdir", return_value=[]):
        try:
            mirror.publish_receipt(archives, record)
        except OSError as error:
            assert "directory listing" in str(error)
        else:
            raise AssertionError("a missing external directory entry was accepted")
    restored = restore.restore(archives / (record["file"] + ".verified.json"), archives, work)
    assert restored["revision"] == last and restored["sampleReceiptLinks"] == last
    latest = restore.restore_latest(before.name, archives, work)
    assert latest["receiptHash"] == restored["receiptHash"] and not latest["rejected"]
    # Independent scratch lookup. The two real external archives stay intact.
    damaged = work / "damaged-copy"
    damaged.mkdir()
    older, newer = records[0], records[-1]
    for entry in (older, newer):
        (damaged / entry["file"]).parent.mkdir(parents=True, exist_ok=True)
    (damaged / older["file"]).symlink_to(archives / older["file"])
    (damaged / newer["file"]).write_bytes(b"incomplete archive")
    index_receipt(damaged, older)
    index_receipt(damaged, newer)
    fallback = restore.restore_latest(before.name, damaged, work)
    assert fallback["revision"] == first and fallback["receiptHash"] == older["receiptHash"]
    assert fallback["rejected"][0]["revision"] == last
    # The immutable receipt still identifies the signed archive if both index files are lost.
    (damaged / (older["file"] + ".verified.json")).write_text(json.dumps(older))
    for slot in receipt_slots(damaged, before.name):
        slot.write_text("incomplete index")
    historical = restore.restore_latest(before.name, damaged, work)
    assert historical["recoverySource"] == "archive_receipt"
    assert historical["receiptHash"] == older["receiptHash"] and historical["sampleReceiptLinks"] == first
    proof = {"room": before.name, "exitChecksAfterBackup": observed, "finalRevision": last,
             "restore": restored, "indexedRestore": latest, "damagedNewestFallback": fallback, "lostIndexRestore": historical,
             "missingDirectoryEntryRejected": True, "archiveDirectory": str(archives), "trainingTruth": False}
    (work / "verification.public.json").write_text(json.dumps(proof, indent=2) + "\n")
    print(work / "verification.public.json")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("before", "after", "local", "external"):
        parser.add_argument(key, type=Path)
    args = parser.parse_args()
    os.umask(0o077)
    run(args.before.resolve(), args.after.resolve(), args.local.resolve(), args.external.resolve())
