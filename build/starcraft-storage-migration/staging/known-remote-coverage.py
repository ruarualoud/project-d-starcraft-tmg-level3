"""Match census entries to verified remote members without fetching payloads."""
from collections import Counter
from datetime import datetime, timezone
import gzip
import hashlib
import json
import os
from pathlib import Path
import tempfile

migration = Path(__file__).resolve().parents[1]
root = migration.parent.parent
receipts = migration / "receipts/ai-new"
census = receipts / "common-census"
known = {}

def read(file):
    return json.loads(file.read_bytes())

def add(digest, size, witness):
    if digest in known:
        assert known[digest][0] == size
    else:
        known[digest] = (size, witness)

verified = read(root / "build/starcraft-r27-oss-restore-20261206/restored-files.public.json")
raw = (root / "build/wave4-r27-fire-direction-20261206/maintenance-r27/files.sha256.private.json").read_bytes()
assert verified["authenticatedDecryption"] and hashlib.sha256(raw).hexdigest() == verified["manifestSHA256"]
for entry in json.loads(raw).values():
    add(entry["sha256"], entry["size"], "r27-OSS")
image = root / "build/starcraft-r27-oss-restore-20261206/restored/payload/reference/deployment-r27.png"
assert hashlib.sha256(image.read_bytes()).hexdigest() == verified["screenshotSHA256"]
add(verified["screenshotSHA256"], image.stat().st_size, "r27-OSS")

for file in receipts.glob("*.git-remote.json"):
    fixed = read(file)
    manifest = receipts / file.name.replace(".git-remote.json", ".git-prepared.json")
    if not manifest.is_file():
        continue
    source = read(manifest)
    assert fixed["remoteRef"] == source["commit"] and fixed["tree"] == source["tree"]
    assert fixed["verifiedPaths"] == len(source["paths"])
    for entry in source["paths"]:
        if not entry.get("deleted"):
            add(entry["sha256"], entry["bytes"], "GitHub")

hf = read(receipts / "hf-fixed-results.json")
for file in receipts.glob("*.hf-fixed.json"):
    fixed = read(file)
    hf[fixed["batch"]] = fixed
for batch, fixed in hf.items():
    manifest = receipts / (batch + ".source-map.json")
    if not manifest.is_file():
        continue
    request = read(migration / "intake/ai-new" / (batch + ".hf-request.json"))
    assert request["localVerified"] and fixed["fullGetVerified"] and fixed["repo"] == request["dataset"]
    assert fixed["path"] == request["objectPath"] and fixed["bytes"] == request["bytes"] and fixed["sha256"] == request["sha256"]
    rows = read(manifest)["rows"]
    assert request["memberCount"] == len(rows) and request["distinctContent"] == len({r["sha256"] for r in rows})
    for entry in rows:
        add(entry["sha256"], entry["bytes"], "HF")

count = Counter()
paths_by_backend = Counter()
unique = set()
checked_roots = []
for file in sorted(census.glob("*.jsonl.gz")):
    metadata = file.with_suffix("").with_suffix(".json")
    if not metadata.is_file():
        continue
    checked_roots.append(read(metadata)["root"])
    with gzip.open(file, "rt") as stream:
        for line in stream:
            _, _, size, digest = json.loads(line)
            if digest is None:
                continue
            count["hashedPaths"] += 1
            count["hashedLogicalBytes"] += size
            if digest in known:
                expected, backend = known[digest]
                assert size == expected
                unique.add(digest)
                paths_by_backend[backend] += 1
                count["matchedPaths"] += 1
                count["matchedLogicalBytes"] += size
report = {"asOf":datetime.now(timezone.utc).isoformat(), "rootsRead":len(checked_roots),
          "rootsPlanned":len(read(census / "scope.json")), "pathsByFirstMatchingBackend":paths_by_backend,
          "counts":count, "distinctMatchedHashes":len(unique), "distinctMatchedBytes":sum(known[h][0] for h in unique),
          "networkBytes":0, "scope":"Referenced r27 OSS members, verified Git source manifests and AI HF. Other archives and unfinished roots are outside this comparison.",
          "diskSpaceReclaimed":0, "safeToDeleteAssessed":False}
with tempfile.NamedTemporaryFile(mode="w", dir=receipts, delete=False) as writer:
    json.dump(report, writer, indent=2)
    writer.flush()
    os.fsync(writer.fileno())
os.replace(writer.name, receipts / "known-remote-coverage.json")
print(json.dumps(report, ensure_ascii=False))
