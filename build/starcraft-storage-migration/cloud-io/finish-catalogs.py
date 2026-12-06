"""Finish only the two December 6 restore catalogs using their issued tickets."""
from pathlib import Path
import datetime
import hashlib
import json
import os
import subprocess
import sys

os.umask(0o077)
tools = Path(__file__).resolve().parent
migration = tools.parent
repo = migration.parents[1]
batch = "scmmetapair"
index = json.loads((tools / f"{batch}-index.json").read_bytes())
allowed = {("wave3", "236-manifest"), ("ai-new", "migration-first-01")}
requests = [json.loads(Path(name).read_bytes()) for name in index.values()]
assert {(item["seat"], item["batch"]) for item in requests} == allowed
if not (tools / f"{batch}.json.gz").is_file():
    raise SystemExit("Waiting for the unlocked official shell to issue the catalog tickets.")
for item in requests:
    subprocess.run([sys.executable, str(tools / "transfer.py"), batch, item["seat"], item["batch"]], cwd=repo, check=True)
subprocess.run([sys.executable, str(tools / "verify-ai-return.py")], cwd=repo, check=True)
wave3 = next(item for item in requests if item["seat"] == "wave3")
receipts = migration / "receipts/wave3"
receipt = json.loads((receipts / "236-manifest.oss-get.json").read_bytes())
assert receipt["fullIndependentGET"] and receipt["objectKey"] == wave3["objectKey"]
cipher = Path(receipt["returnPath"])
assert cipher.is_file() and not cipher.samefile(wave3["cipherPath"])
assert hashlib.sha256(cipher.read_bytes()).hexdigest() == wave3["cipherSHA256"] == receipt["sha256"]
plain = subprocess.check_output(["gpg", "--homedir", str(repo / "build/gscm2"), "--batch", "--pinentry-mode", "loopback", "--passphrase-file", str(repo / "build/starcraft-r27-oss-restore-20261206/key/r27-openpgp.passphrase"), "--decrypt", str(cipher)], stderr=subprocess.DEVNULL)
assert hashlib.sha256(plain).hexdigest() == wave3["plainSha256"]
manifest = json.loads(plain)
for name in ("236-volume", "236-index"):
    obj = json.loads((receipts / f"{name}.oss-get.json").read_bytes())
    assert obj["fullIndependentGET"] and obj["sha256"].encode() in plain
out = receipts / "236-manifest.oss-restored.json"
record = {"time": datetime.datetime.now().astimezone().isoformat(), "fullIndependentGET": True, "decryption": True, "plainSHA256": wave3["plainSha256"], "cipherSHA256": receipt["sha256"], "referencedObjectsVerified": 2}
temp = out.with_suffix(".new")
temp.write_text(json.dumps(record, indent=2))
os.replace(temp, out)
subprocess.run([sys.executable, str(migration / "staging/register-status.py")], cwd=repo, check=True)
print("Both catalogs independently published, read back and decrypted.")
