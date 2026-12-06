"""Preserve additional seat-visible experiment reports for private HF using the frozen census."""
import gzip
import hashlib
import json
import os
import re
import subprocess
import sys
import io
import tempfile
import zipfile
from pathlib import Path

root = Path.cwd()
migration = root / "build/starcraft-storage-migration"
receipts = migration / "receipts/ai-new"
intake = migration / "intake/ai-new"
frames = sys.argv[1:] == ["--board-frames"]
if sys.argv[1:] and not frames:
    raise SystemExit("usage: ai-offline-reports.py [--board-frames]")
batch = "ai-board-frames-03" if frames else "ai-offline-reports-02"
request = intake / (batch + ".hf-request.json")
cipher = intake / (batch + ".zip.gpg")
roots = {"wave4-offline-resume-20261204", "wave4-deployment-cost-and-stage1-20261204",
         "wave4-L-ledger-audit-kY47nl", "wave4-luna-stage1-e36e7318"}
if frames:
    roots = {"wave4-offline-resume-20261204", "wave4-luna-stage1-e36e7318",
             "wave4-r21-shade-target-20261206", "wave4-r14-shade-filter-20261205",
             "wave4-r3-r23-cross-check-20261204", "wave4-r18-dark-swarm-20261205"}
token = re.compile(rb"-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|(?:sk-(?:proj-)?|hf_|gh[pousr]_)[A-Za-z0-9_-]{25,}|(?:OSSAccessKeyId|X-Amz-Signature)=|AKIA[A-Z0-9]{16}|LTAI[A-Za-z0-9]{16}", re.I)
private_field = re.compile(r"pass(word|phrase)|private.?key|hmac.?secret|store.?key|access.?token|refresh.?token|authorization|credential|session.?cookie|raw.?response|api.?key|signed.?url", re.I)
os.umask(0o077)

def safe(value):
    if isinstance(value, dict):
        return all(not (private_field.search(k) and v) and safe(v) for k, v in value.items())
    if isinstance(value, list):
        return all(safe(v) for v in value)
    return True

def save(path, data):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as writer:
        writer.write(json.dumps(data, ensure_ascii=False, indent=2).encode())
        writer.flush()
        os.fsync(writer.fileno())
    os.replace(writer.name, path)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def payload_valid(data):
    if frames:
        from PIL import Image
        with Image.open(io.BytesIO(data)) as image:
            ok = image.format == "PNG" and image.size == (1100, 1150) and not image.info
            image.verify()
        return ok
    return not token.search(data) and safe(json.loads(data))

def verify():
    with tempfile.TemporaryFile(dir=migration / "staging") as restored:
        subprocess.run(["gpg", "--homedir", str(root / "build/gscm2"), "--batch", "--pinentry-mode", "loopback",
                        "--passphrase-file", str(root / "build/starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase"),
                        "--output", "-", "--decrypt", str(cipher)], stdout=restored, stderr=subprocess.DEVNULL, check=True)
        restored.seek(0)
        plain_sha = hashlib.file_digest(restored, "sha256").hexdigest()
        restored.seek(0)
        with zipfile.ZipFile(restored) as archive:
            manifest = json.loads(archive.read("manifest.json"))
            assert manifest["batch"] == batch and archive.testzip() is None
            sizes = {row["sha256"]: row["bytes"] for row in manifest["rows"]}
            assert set(archive.namelist()) == {"manifest.json"} | {"data/" + digest for digest in sizes}
            for digest, size in sizes.items():
                blob = archive.read("data/" + digest)
                assert len(blob) == size and sha(blob) == digest and payload_valid(blob)
        return manifest, plain_sha

if not cipher.exists():
    census = receipts / "common-census"
    rows, held, content, seen_roots = [], [], {}, set()
    old_paths = {x["path"] for x in json.loads((receipts / "ai-trial-public-20261207.source-map.json").read_bytes())["rows"]}
    remote_hashes, existing = set(), []
    if frames:
        restored = json.loads((root / "build/starcraft-r27-oss-restore-20261206/restored-files.public.json").read_bytes())
        remote_manifest = (root / "build/wave4-r27-fire-direction-20261206/maintenance-r27/files.sha256.private.json").read_bytes()
        assert restored["authenticatedDecryption"] and sha(remote_manifest) == restored["manifestSHA256"]
        remote_hashes = {row["sha256"] for row in json.loads(remote_manifest).values()} | {restored["screenshotSHA256"]}
    for meta in sorted(census.glob("*.json")):
        index = meta.with_suffix(".jsonl.gz")
        if not index.is_file():
            continue
        base = Path(json.loads(meta.read_bytes())["root"])
        if base.parent != Path("build") or base.name not in roots:
            continue
        seen_roots.add(base.name)
        with gzip.open(index, "rt") as listing:
            for line in listing:
                name, _, size, digest = json.loads(line)
                relative = base / name
                matches = bool(re.fullmatch(r"(verified-r[0-9]{3,4}|deployment-r[0-9]+|luna-r[0-9]+-verified-media-(stop|signed))\.png", relative.name)) if frames else name.endswith(".public.json")
                if not matches or str(relative) in old_paths:
                    continue
                path = root / relative
                if size > 2_000_000 or path.resolve() != path or not path.is_file():
                    held.append([str(relative), "path or size review"])
                    continue
                data = path.read_bytes()
                if len(data) != size or sha(data) != digest:
                    held.append([str(relative), "changed after census"])
                    continue
                if digest in remote_hashes:
                    existing.append({"path":str(relative), "bytes":size, "sha256":digest})
                    continue
                if not payload_valid(data):
                    held.append([str(relative), "restricted content review"])
                    continue
                rows.append({"path":str(relative), "bytes":size, "sha256":digest})
                content[digest] = data
    assert seen_roots == roots and rows
    manifest = {"schema":1, "batch":batch, "roots":sorted(roots), "rows":rows, "held":held}
    if frames:
        manifest.update(alreadyInR27=existing, r27CipherSHA256=restored["cipherSHA256"])
    with tempfile.TemporaryFile(dir=migration / "staging") as plain:
        with zipfile.ZipFile(plain, "w", compression=zipfile.ZIP_DEFLATED) as archive:
            for digest, data in sorted(content.items()):
                archive.writestr("data/" + digest, data)
            archive.writestr("manifest.json", json.dumps(manifest, ensure_ascii=False).encode())
        plain.seek(0)
        with tempfile.NamedTemporaryFile(dir=intake) as encrypted:
            subprocess.run(["gpg", "--homedir", str(root / "build/gscm1"), "--batch", "--trust-model", "always",
                            "--recipient-file", str(migration / "crypto/recipients.asc"), "--output", "-", "--encrypt"],
                           stdin=plain, stdout=encrypted, stderr=subprocess.DEVNULL, check=True)
            encrypted.flush()
            os.fsync(encrypted.fileno())
            os.link(encrypted.name, cipher)
manifest, plain_sha = verify()
digest = sha(cipher.read_bytes())
record = {"seat":"ai-new", "batch":batch, "category":"encrypted seat-visible experiment reports",
          "cipherPath":str(cipher), "bytes":cipher.stat().st_size, "sha256":digest, "plainSha256":plain_sha,
          "memberCount":len(manifest["rows"]), "distinctContent":len({r["sha256"] for r in manifest["rows"]}),
          "dataset":"rualoud/starcraftai", "objectPath":"migration/ai-new/"+digest+".zip.gpg",
          "requiredVisibility":"private", "localVerified":True}
if frames:
    record["category"] = "encrypted game-generated battlefield renders"
if request.exists():
    assert json.loads(request.read_bytes()) == record
save(receipts / (batch + ".source-map.json"), manifest)
save(request, record)
print(batch, "paths", record["memberCount"], "unique", record["distinctContent"], "held", len(manifest["held"]), "bytes", record["bytes"])
