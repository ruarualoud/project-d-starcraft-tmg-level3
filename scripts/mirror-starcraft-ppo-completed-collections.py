"""Archive cold-verified PPO exports and their final native room as a recoverable collection."""
import argparse
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import sqlite3
import subprocess
import sys
import time
from uuid import uuid4

from starcraft_ppo_archive_index import archive_relative_path, room_directory
from starcraft_ppo_archive_io import file_hash, json_bytes, write_local


def read(path):
    return json.loads(path.read_bytes())


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def copy_checked(source, target, expected=None):
    target.parent.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256()
    with source.open("rb") as src, target.open("xb") as dst:
        st = os.fstat(src.fileno())
        for chunk in iter(lambda: src.read(1024 * 1024), b""):
            dst.write(chunk)
            digest.update(chunk)
        dst.flush()
        os.fsync(dst.fileno())
    now = source.stat()
    require((st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns) ==
            (now.st_dev, now.st_ino, now.st_size, now.st_mtime_ns), "source changed during copy")
    actual = digest.hexdigest()
    require(expected is None or actual == expected, "source SHA-256 differs: " + source.name)
    require(target.stat().st_size == st.st_size and file_hash(target, uncached=True) == actual,
            "readback differs: " + target.name)
    return {"sha256": actual, "bytes": st.st_size}


def checked_path(root, rel):
    path = Path(rel)
    require(not path.is_absolute() and path.parts and ".." not in path.parts, "invalid bundle path")
    result = root / path
    require(result.resolve().is_relative_to(root.resolve()), "bundle member outside archive")
    return result


def verify_bundle(receipt, destination):
    bundle = checked_path(destination, receipt["bundle"])
    manifest_file = bundle / "manifest.public.json"
    require(file_hash(manifest_file, uncached=True) == receipt["manifestSha256"], "manifest digest differs")
    manifest = read(manifest_file)
    require(manifest["schema"] == "starcraft_ppo_completed_collection_v1", "unknown collection archive")
    require(manifest["room"] == receipt["room"], "room differs")
    for name, member in manifest["files"].items():
        file = checked_path(bundle, name)
        require(file.stat().st_size == member["bytes"] and file_hash(file, uncached=True) == member["sha256"],
                "archived member differs: " + name)
    return bundle, manifest


def publish_external_receipt(bundle, proof):
    data = json_bytes(proof)
    file = bundle / "archive.verified.json"
    try:
        with file.open("xb") as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
    except FileExistsError:
        pass
    require(file_hash(file, uncached=True) == hashlib.sha256(data).hexdigest(),
            "external collection receipt readback failed")
    return file


def capture(collection_file, archives, destination, state, native_receipt=None):
    collection_file = collection_file.absolute()
    job = collection_file.parent
    collection = read(collection_file)
    require(len(collection["results"]) == 1, "expected a single scheduled room")
    item, = collection["results"]
    room_id = item["episodeId"]
    room_directory(room_id)
    room = Path(item["directory"]).resolve(strict=True)
    require(room.name == room_id, "room path differs from collection")
    require(room.stat().st_dev != archives.stat().st_dev, "native archive is on the live volume")
    if not destination.exists():
        require(room.stat().st_dev != destination.parent.stat().st_dev, "finished archive parent is on the live volume")
        destination.mkdir(exist_ok=True)
    require(room.stat().st_dev != destination.stat().st_dev, "finished data must be copied off the live volume")
    progress = read(job / "verification-progress.public.json")
    cold_report = read(job / "verification.public.json")
    require(len(cold_report["results"]) == 1, "expected a single cold result")
    cold, = cold_report["results"]
    # The collection identity uses the same number and property encoding as the cold verifier.
    canonical = (
        "import fs from 'node:fs';"
        "import {hashStarcraftTmgContract as hash} from './packages/authoritative-engine/referee-crypto-v1.mjs';"
        "const collection=JSON.parse(fs.readFileSync(process.argv[1],'utf8'));"
        "process.stdout.write(hash(collection));"
    )
    digest = subprocess.run(["node", "--input-type=module", "-e", canonical, str(collection_file.resolve())],
                            cwd=Path(__file__).resolve().parents[1], check=True, capture_output=True, text=True).stdout
    require(digest == cold_report["sourceCollectionHash"], "cold report belongs to a different collection")
    require(progress["complete"] is True and cold["coldProcessReplay"] is True and cold["actorReencodingMatches"] is True,
            "cold replay and player encoding are incomplete")
    require(item["acceptedJournal"] == cold["checks"]["actions"] == progress["verifiedActions"] == item["decisions"],
            "verified decision count differs")
    require(cold_report["policyId"] == collection["policyId"] == item["policyId"], "policy differs")
    for key in ("episodeId", "rolloutHash", "trajectoryHash", "sourceTrajectoryHash", "finalStateHash"):
        require(item[key] == cold[key], "cold source differs: " + key)
    require(cold["terminal"] == item["terminated"] and item["truncated"] != item["terminated"], "terminal flags differ")
    require(read(room / "result.public.json") == item, "room result differs from collection")
    if native_receipt is None:
        require(room.parent == job.resolve() and re.fullmatch(r"[0-9a-f]{64}", job.name), "unexpected campaign job")
    committed = read(native_receipt or state / room_id / "confirmed.public.json")
    native_file = archive_relative_path(committed)
    receipt_rel = Path(str(native_file) + ".verified.json")
    receipt_bytes = (archives / receipt_rel).read_bytes()
    require(json.loads(receipt_bytes) == committed, "external native receipt changed")
    require(native_receipt is not None or committed["job"] == job.name, "native job differs")
    require(committed["room"] == room_id and committed["stateHash"] == item["finalStateHash"]
            and committed["revision"] == item["decisions"], "native archive is not the cold-verified endpoint")
    db = sqlite3.connect((room / "room.sqlite").as_uri() + "?mode=ro", uri=True, timeout=3)
    try:
        head = db.execute("select state_revision from sc_rooms where room_id=?", (room_id,)).fetchone()
        require(head == (committed["revision"],), "live native head differs")
        rows = db.execute("select payload_json from sc_public_journal where room_id=? order by sequence desc", (room_id,))
        last = next(row["payload"] for (payload,) in rows if (row := json.loads(payload))["type"] == "accepted_transition")
        require(last["journalHash"] == committed["receiptHash"] and last["postStateHash"] == committed["stateHash"],
                "native receipt differs from original")
    finally:
        db.close()

    source_name = item.get("sourceTrajectoryFile", "trajectory.json")
    require(source_name in ("trajectory.json", "trajectory.json.gz", "trajectory.json.br"), "unknown trajectory format")
    job_files = ["collection.public.json", "verification.public.json", "verification-progress.public.json",
                 "behavior-checkpoint.json", "scenario-source.public.json", "admission-request.public.json"]
    if (job / "pilot-scope-request.public.json").is_file():
        job_files.append("pilot-scope-request.public.json")
    room_files = [source_name, "rollout.json", "learner-trajectory.json", "result.public.json",
                  "admission.public.json", "replay.public.json", "decision-evidence.public.json"]
    if "signedMovementDecisions" in cold["checks"] or (room / "movement-relations.public.json").exists():
        room_files.append("movement-relations.public.json")
    inputs = {Path("exports", name): job / name for name in job_files}
    inputs.update({Path("exports", room_id, name): room / name for name in room_files})
    native_key = Path("native") / native_file
    inputs[native_key] = archives / native_file
    inputs[Path("native") / receipt_rel] = archives / receipt_rel
    expected = {native_key: committed["sha256"], Path("native") / receipt_rel: hashlib.sha256(receipt_bytes).hexdigest()}
    if source_name.endswith(".br"):
        expected[Path("exports", room_id, source_name)] = item["sourceTrajectoryFileSha256"]
    identity = {name: file_hash(job / name) for name in job_files if name.endswith(".public.json")}
    local = state / "completed-collections" / room_id
    local.mkdir(parents=True, exist_ok=True)
    cursor = local / "confirmed.public.json"
    with (local / "worker.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if cursor.exists():
            previous = read(cursor)
            try:
                saved_dir, saved = verify_bundle(previous, destination)
                if saved["recordDigests"] == identity and saved["nativeSha256"] == committed["sha256"]:
                    publish_external_receipt(saved_dir, previous)
                    return previous
            except (OSError, ValueError, KeyError):
                pass
        rel = Path(room_id, uuid4().hex)
        bundle = destination / rel
        bundle.mkdir(parents=True)
        files = {str(key): copy_checked(source, bundle / key, expected.get(key)) for key, source in inputs.items()}
        require(all(identity[name] == files[str(Path("exports", name))]["sha256"] == file_hash(job / name)
                    for name in identity), "collection records changed before publication")
        require(read(collection_file) == collection and read(job / "verification.public.json") == cold_report
                and read(job / "verification-progress.public.json") == progress, "cold results changed during capture")
        manifest = {"schema":"starcraft_ppo_completed_collection_v1", "room":room_id, "recordDigests":identity,
                    "sourceCollection":str(collection_file), "recordedRoomDirectory":item["directory"],
                    "nativeReceipt":str(Path("native") / receipt_rel), "nativeSha256":committed["sha256"],
                    "decisions":item["decisions"], "terminated":item["terminated"], "truncated":item["truncated"],
                    "rolloutHash":item["rolloutHash"], "trajectoryHash":item["trajectoryHash"],
                    "finalStateHash":item["finalStateHash"], "files":files, "trainingTruth":False}
        data = json_bytes(manifest)
        with (bundle / "manifest.public.json").open("xb") as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        proof = {"room":room_id, "bundle":str(rel), "manifestSha256":hashlib.sha256(data).hexdigest()}
        require(file_hash(bundle / "manifest.public.json", uncached=True) == proof["manifestSha256"], "manifest readback failed")
        external_receipt = publish_external_receipt(bundle, proof)
        entries = {}
        for file in [bundle / key for key in files] + [bundle / "manifest.public.json", external_receipt]:
            while file != destination:
                entries.setdefault(file.parent, set()).add(file.name)
                file = file.parent
        require(all(names.issubset(os.listdir(parent)) for parent, names in entries.items()),
                "external archive entry missing from directory listing")
        # This receipt is independent of the campaign scheduler's score and admission.
        write_local(cursor, proof)
        return proof


def restore(receipt_file, destination, output):
    output = output.resolve(strict=True)
    receipt = read(receipt_file)
    bundle, manifest = verify_bundle(receipt, destination)
    command = [sys.executable, str(Path(__file__).with_name("restore-starcraft-ppo-room-archive.py")),
               str(checked_path(bundle, manifest["nativeReceipt"])), str(bundle / "native"), str(output)]
    native = json.loads(subprocess.run(command, check=True, capture_output=True, text=True).stdout)
    require(native["stateHash"] == manifest["finalStateHash"] and native["revision"] == manifest["decisions"]
            and native["archiveSha256"] == manifest["nativeSha256"], "restored native endpoint differs")
    job = Path(native["restoredRoom"]).parent
    # The native restore and the completed collection each have their own verification report.
    (job / "verification.public.json").rename(job / "native-restore.public.json")
    for name, member in manifest["files"].items():
        key = Path(name)
        if key.parts[0] == "exports":
            copy_checked(checked_path(bundle, name), checked_path(job, Path(*key.parts[1:])), member["sha256"])
    # The original signed collection and cold report retain their original path and digest.
    # A separate index lets the ordinary cold verifier use this restored room on a new disk.
    replay_dir = job / "replay-check"
    replay_dir.mkdir()
    index = read(job / "collection.public.json")
    index["results"][0]["directory"] = str(job / native["room"])
    write_local(replay_dir / "collection.public.json", index)
    for name in ("behavior-checkpoint.json", "scenario-source.public.json"):
        copy_checked(job / name, replay_dir / name, manifest["files"]["exports/" + name]["sha256"])
    result = {"restoredJob":str(job), "originalRoomDirectory":manifest["recordedRoomDirectory"],
              "replayCollection":str(replay_dir / "collection.public.json"),
              "room":native["room"], "revision":native["revision"], "stateHash":native["stateHash"],
              "nativeReceiptHash":native["receiptHash"], "manifestSha256":receipt["manifestSha256"],
              "verifiedFiles":len(manifest["files"]), "trainingTruth":False}
    write_local(job / "collection-restore.public.json", result)
    return result


def watch(games, archives, destination, state, coordinator):
    os.nice(10)
    finished = {}
    while True:
        # Observe process exit before the final scan so the verifier's last atomic write is visible.
        running = True
        try:
            os.kill(coordinator, 0)
        except ProcessLookupError:
            running = False
        retry = False
        try:
            jobs = list(games.iterdir())
        except OSError as error:
            if not running and isinstance(error, FileNotFoundError):
                return
            print(json.dumps({"gamesUnavailable":str(error)}), flush=True)
            time.sleep(45)
            continue
        for job in jobs:
            if not re.fullmatch(r"[0-9a-f]{64}", job.name):
                continue
            progress = job / "verification-progress.public.json"
            try:
                stamp = progress.stat()
            except FileNotFoundError:
                continue
            except OSError as error:
                retry = True
                print(json.dumps({"job":job.name, "backupPending":str(error)}), flush=True)
                continue
            try:
                marker = (stamp.st_ino, stamp.st_size, stamp.st_mtime_ns)
                if finished.get(job.name) == marker or read(progress).get("complete") is not True:
                    continue
                result = capture(job / "collection.public.json", archives, destination, state)
                finished[job.name] = marker
                print(json.dumps(result), flush=True)
            except (OSError, ValueError, KeyError, sqlite3.Error, StopIteration, subprocess.SubprocessError) as error:
                retry = True
                print(json.dumps({"job":job.name, "backupPending":str(error)}), flush=True)
        if not running and not retry:
            return
        time.sleep(45)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("capture", "watch", "restore"):
        sub = commands.add_parser(name)
        sub.add_argument("--destination", type=Path, required=True)
        if name == "restore":
            sub.add_argument("--receipt", type=Path, required=True)
            sub.add_argument("--output", type=Path, required=True)
        else:
            sub.add_argument("--archives", type=Path, required=True)
            sub.add_argument("--state", type=Path, required=True)
            if name == "capture":
                sub.add_argument("--collection", type=Path, required=True)
                sub.add_argument("--native-receipt", type=Path)
            else:
                sub.add_argument("--games", type=Path, required=True)
                sub.add_argument("--coordinator", type=int, required=True)
    args = parser.parse_args()
    os.umask(0o077)
    if args.command == "restore":
        print(json.dumps(restore(args.receipt, args.destination, args.output)))
    elif args.command == "capture":
        print(json.dumps(capture(args.collection, args.archives, args.destination, args.state, args.native_receipt)))
    else:
        require(args.coordinator > 1, "invalid campaign coordinator PID")
        watch(args.games, args.archives, args.destination, args.state, args.coordinator)
