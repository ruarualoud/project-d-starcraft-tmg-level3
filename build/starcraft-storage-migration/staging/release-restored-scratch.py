"""Preflight the two named seat inventories; --apply requires their saved preflight."""
import ctypes
import datetime
import fcntl
import hashlib
import json
import os
from pathlib import Path
import stat
import struct
import subprocess
import sys
import tempfile

migration = Path(__file__).resolve().parents[1]
receipts = migration / "receipts"
staging = migration / "staging"
old = receipts / "old-table-observer"
wave = receipts / "wave3"
preflight = receipts / "readback-13-preflight.json"
journal = receipts / "readback-13-released.jsonl"
final = receipts / "readback-13-release.json"
os.umask(0o077)

def read(path):
    return json.loads(path.read_bytes())

def digest(path):
    with path.open("rb") as fp:
        return hashlib.file_digest(fp, "sha256").hexdigest()

def save(path, value):
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as f:
        json.dump(value, f, ensure_ascii=False, indent=2)
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name, path)

def available():
    fs = os.statvfs(migration)
    return fs.f_bavail * fs.f_frsize

def stamp():
    return datetime.datetime.now().astimezone().isoformat()

def private_size(path):
    # Darwin ATTR_CMNEXT_PRIVATESIZE with FSOPT_ATTR_CMN_EXTENDED.
    attr = struct.pack("=HH5I", 5, 0, 0x80000000, 0, 0, 0, 8)
    result = ctypes.create_string_buffer(64)
    get = ctypes.CDLL(None, use_errno=True).getattrlist
    if get(os.fsencode(path), attr, result, len(result), 0x20) != 0:
        raise OSError(ctypes.get_errno(), "getattrlist")
    length, _, _, _, _, flags = struct.unpack_from("=6I", result.raw)
    assert length >= 32 and flags & 8
    return struct.unpack_from("=Q", result.raw, 24)[0]

def rows():
    items = []
    for row in read(old / "oss-readback-release-candidates.json")["paths"]:
        fetched = read(Path(row["returnReceipt"]))
        restored = read(Path(row["decryptedReceipt"]))
        assert restored["localDecryptionVerified"] and restored["memberHashesVerified"] > 0
        assert fetched["sha256"] == restored["sha256"] == row["verifiedOSS"]["sha256"]
        assert Path(fetched["returnPath"]) == Path(row["path"])
        items.append((row, fetched, Path(row["keptLocalCipherSource"]), fetched["sha256"],
                      staging / "oss-return/old-table-observer"))
    assert len(items) == 8
    for row in read(wave / "cleanup-readback-candidates.json")["files"]:
        batch = row["batch"]
        assert batch in ("236", "260.3")
        fetched = read(wave / (batch + "-volume.oss-get.json"))
        restored = read(wave / ("236-oss-verified.json" if batch == "236" else "260.3-oss-restored.json"))
        expected = {fetched["sha256"], restored.get("zipSha256") or restored["plaintext_zip_sha256"]}
        assert row["sha256"] in expected and row["OSSObjectKey"] == fetched["objectKey"]
        items.append((row, fetched, Path(row["retainedCipher"][0]), row["sha256"], staging / "wave3-pvp" / batch))
    assert len(items) == 13 and len({r[0]["path"] for r in items}) == 13
    return items

def handles(paths):
    result = subprocess.run(["/usr/sbin/lsof", "-nP", "-t", "--", *[str(p) for p in paths]], capture_output=True)
    assert result.returncode == 1 and not result.stdout.strip() and not result.stderr.strip(), "file in use or handle check incomplete"

def validate(items, done):
    checked, sources = [], {}
    for row, fetched, keep, expected, allowed in items:
        path = Path(row["path"])
        assert path.resolve() == path and path.is_relative_to(allowed)
        assert keep.resolve() == keep and keep.is_relative_to(migration / "intake")
        assert fetched["fullIndependentGET"] and fetched["bytes"] == fetched["downloadedBytes"]
        assert fetched["bucket"] == "sc-backup-test-qlrzr029sk" and fetched["region"] == "oss-cn-hangzhou"
        assert fetched["etag"] and fetched["objectKey"].endswith(fetched["sha256"])
        if keep not in sources:
            sources[keep] = digest(keep)
        assert sources[keep] == fetched["sha256"] and keep.stat().st_size == fetched["bytes"]
        if str(path) in done:
            assert not path.exists()
            continue
        s = path.lstat()
        assert stat.S_ISREG(s.st_mode) and s.st_nlink == 1 and (s.st_dev,s.st_ino) == (row["device"],row["inode"])
        assert not keep.samefile(path) and s.st_size == row["bytes"] and digest(path) == expected
        checked.append(dict(path=str(path), inode=s.st_ino, dev=s.st_dev, mtime=s.st_mtime_ns, bytes=s.st_size,
                            exclusiveBytes=private_size(path), sha256=expected, keep=str(keep), objectKey=fetched["objectKey"]))
    if checked:
        handles([r["path"] for r in checked])
    return checked

assert sys.argv[1:] in ([], ["--apply"])
with (migration / "locks/readback-13.lock").open("a") as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    if final.exists():
        print("already released", read(final)["removed"])
        sys.exit(0)
    done = {json.loads(l)["path"] for l in journal.read_text().splitlines()} if journal.exists() else set()
    verified = validate(rows(), done)
    if not sys.argv[1:]:
        assert not done
        save(preflight, {"at":stamp(),"files":verified,"exclusiveBytes":sum(v["exclusiveBytes"] for v in verified)})
        print("preflight", len(verified), read(preflight)["exclusiveBytes"])
        sys.exit(0)
    baseline = read(preflight)
    recorded = {r["path"]:r for r in baseline["files"]}
    assert done <= recorded.keys()
    assert {k:v for k,v in recorded.items() if k not in done} == {r["path"]:r for r in verified}
    before_file=receipts / "readback-13-volume-before.json"
    if not before_file.exists():
        save(before_file, {"at":stamp(),"bytes":available()})
    with journal.open("a") as fp:
        for row in verified:
            path = Path(row["path"])
            s = path.lstat()
            assert (s.st_dev,s.st_ino,s.st_mtime_ns,s.st_nlink) == (row["dev"],row["inode"],row["mtime"],1)
            path.unlink()
            fp.write(json.dumps({"path":str(path),"at":stamp()})+"\n")
            fp.flush()
            os.fsync(fp.fileno())
    assert all(not Path(v["path"]).exists() for v in baseline["files"])
    after = available()
    before = read(before_file)["bytes"]
    save(final,{"at":stamp(),"removed":len(baseline["files"]),"exclusiveBytes":baseline["exclusiveBytes"],
                "volumeBefore":before,"volumeAfter":after,"volumeDelta":after-before})
    print("released",read(final))
