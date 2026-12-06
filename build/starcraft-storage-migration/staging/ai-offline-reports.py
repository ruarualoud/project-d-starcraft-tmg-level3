"""Preserve additional seat-visible experiment reports for private HF using the frozen census."""
import gzip
import hashlib
import json
import os
import re
import subprocess
import tempfile
import zipfile
from pathlib import Path

root = Path.cwd()
migration = root / "build/starcraft-storage-migration"
receipts = migration / "receipts/ai-new"
intake = migration / "intake/ai-new"
batch = "ai-offline-reports-02"
request = intake / (batch + ".hf-request.json")
cipher = intake / (batch + ".zip.gpg")
roots = {"wave4-offline-resume-20261204", "wave4-deployment-cost-and-stage1-20261204",
         "wave4-L-ledger-audit-kY47nl", "wave4-luna-stage1-e36e7318"}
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
                assert len(blob) == size and sha(blob) == digest and safe(json.loads(blob)) and not token.search(blob)
        return manifest, plain_sha

if not cipher.exists():
    census = receipts / "common-census"
    rows, held, content, seen_roots = [], [], {}, set()
    old_paths = {x["path"] for x in json.loads((receipts / "ai-trial-public-20261207.source-map.json").read_bytes())["rows"]}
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
                if not name.endswith(".public.json") or str(relative) in old_paths:
                    continue
                path = root / relative
                if size > 2_000_000 or path.resolve() != path or not path.is_file():
                    held.append([str(relative), "path or size review"])
                    continue
                data = path.read_bytes()
                if len(data) != size or sha(data) != digest:
                    held.append([str(relative), "changed after census"])
                    continue
                if token.search(data) or not safe(json.loads(data)):
                    held.append([str(relative), "restricted content review"])
                    continue
                rows.append({"path":str(relative), "bytes":size, "sha256":digest})
                content[digest] = data
    assert seen_roots == roots and rows
    manifest = {"schema":1, "batch":batch, "roots":sorted(roots), "rows":rows, "held":held}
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
if request.exists():
    assert json.loads(request.read_bytes()) == record
save(receipts / (batch + ".source-map.json"), manifest)
save(request, record)
print(batch, "paths", record["memberCount"], "unique", record["distinctContent"], "held", len(manifest["held"]), "bytes", record["bytes"])
