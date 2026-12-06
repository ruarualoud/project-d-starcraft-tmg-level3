"""Exercise the acknowledged-data/lost-client-reply boundary in an isolated object store."""
import hashlib
import fcntl
import json
import os
from pathlib import Path
import sys
import time

work=Path(__file__).resolve().parent
if '--healthy-window' in sys.argv[2:]:
    window=(work.parent/'locks/healthy-read-window.lock').open('a')
    fcntl.flock(window,fcntl.LOCK_EX)
def filehash(f):
    sha=hashlib.sha256()
    start=time.monotonic()
    amount=0
    for block in iter(lambda:f.read(262144),b''):
        sha.update(block)
        amount+=len(block)
        time.sleep(max(0, start+amount/(8*1024*1024)-time.monotonic()))
    return sha.hexdigest()
record=Path(sys.argv[1]).resolve()
r=json.loads(record.read_bytes())
root=work/'interrupted-archive-drill'/r['batch']
root.mkdir(parents=True,exist_ok=True,mode=0o700)
def publish():
    added=[]
    for src,key in [(Path(r['ciphertextPath']),r['cipherSha256']+'.gpg'),(record,'published.json')]:
        try:
            os.link(src,root/key)
            added.append(key)
        except FileExistsError:
            pass
    with (root/(r['cipherSha256']+'.gpg')).open('rb') as f:
        assert filehash(f)==r['cipherSha256']
    assert (root/'published.json').read_bytes()==record.read_bytes()
    return added
# Complete both immutable writes and lose the reply before a client ACK exists.
first=publish()
before=sorted(x.name for x in root.iterdir())
second=publish()
after=sorted(x.name for x in root.iterdir())
assert not second and before==after and len(after)==2
print(json.dumps(dict(batch=r['batch'],backend='isolated healthy filesystem, create-if-absent',
                      failureBoundary='after object and manifest publication, before client ACK',
                      firstCreated=len(first),before=len(before),after=len(after),retryAdded=0,
                      ciphertextSha256=r['cipherSha256'],manifestSha256=r['manifestSha256'])))
