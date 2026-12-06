"""Match only the PPO source hashes against the shared, OSS-restored source archive."""
from collections import Counter
import fcntl,hashlib,json,time,zipfile
from pathlib import Path
w=Path(__file__).resolve().parent
b=w.parent
proof=json.loads((b/'receipts/ai-new/source-rescue-01.oss-restored.json').read_bytes())
assert proof['fullIndependentGET'] and proof['decryption'] and proof['zipCRC']
local=json.loads((b/'receipts/ppo/source-capture-01.json').read_bytes())['sourceManifestSha256']
raw=(w/'source-batch/manifests'/(local+'.json')).read_bytes()
assert hashlib.sha256(raw).hexdigest()==local
rows=json.loads(raw)['entries']
archive=b/'intake/ai-new/source-rescue.zip'
matched=[];absent=[]
with (b/'locks/healthy-read-window.lock').open('a') as window:
    fcntl.flock(window,fcntl.LOCK_EX)
    with archive.open('rb') as f:
        sha=hashlib.sha256();start=time.monotonic()
        while buf:=f.read(262144):
            sha.update(buf)
            time.sleep(max(0,start+f.tell()/8388608-time.monotonic()))
        assert sha.hexdigest()==proof['plainSHA256']
    with zipfile.ZipFile(archive) as z:
        for r in rows:
            key='objects/'+r['sha256']
            try:v=z.read(key)
            except KeyError:
                absent.append(r['sha256']);continue
            assert len(v)==r['size'] and hashlib.sha256(v).hexdigest()==r['sha256']
            matched.append(r)
out=dict(archiveObject=proof['from'],archiveCipherSha256=proof['cipherSHA256'],verifiedPlainZipSha256=proof['plainSHA256'],
         sharedArchiveFullGETDecryptionAndCRC=True,localSourceManifest=local,ppoPaths=len(rows),matchedPaths=len(matched),
         groups=dict(Counter(r['group'] for r in matched)),uniqueBytes=sum(r['size'] for r in matched),missingHashes=absent,
         chargedAdditionalObjectBytes=0,exactPPOSealedBatchUploadIndependentlyVerified=False)
(w.parent/'receipts/ppo/shared-source-coverage.json').write_text(json.dumps(out,indent=2,ensure_ascii=False))
print('matched PPO paths in independently verified shared OSS archive',len(matched),'of',len(rows))
