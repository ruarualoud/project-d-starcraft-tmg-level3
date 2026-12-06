"""Measure reversible R445 recovery using the already preserved R446 native archive."""
import gzip
import hashlib
import json
import os
import subprocess
import threading
import time
import zipfile
from pathlib import Path
w=Path(__file__).resolve().parent
os.umask(0o077)
def read(p):return json.loads(p.read_bytes())
a=read(w/'legacy-r446.json')
roots=read(w/'route-inventory.json')['roots']
with gzip.open(w/'route-files.jsonl.gz','rt') as src:
    names=[p for r,p,n,t in map(json.loads,src) if r=='lenovo-ppo' and '/by-room/'+a['room']+'/' in p and '-r000445-' in p and p.endswith('.zip')]
assert len(names)==1
target=Path(roots['lenovo-ppo'])/names[0]
base=Path(a['localArchive'])
assert base.is_file() and hashlib.file_digest(base.open('rb'),'sha256').hexdigest()==a['archiveSha256']
def members(p):
    with zipfile.ZipFile(p) as z:return {i.filename for i in z.infolist()}
assert members(base)==members(target)
expected=hashlib.sha256()
t0=time.monotonic()
cmd=['zstd','-q','-1','-T1','--patch-from='+str(base),'--stream-size='+str(target.stat().st_size),'-c','-']
p=subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
errors=[]
def feed():
    try:
        n=0;start=time.monotonic()
        with target.open('rb') as f,p.stdin:
            while block:=f.read(262144):
                expected.update(block);p.stdin.write(block);n+=len(block)
                time.sleep(max(0,start+n/(8*1024**2)-time.monotonic()))
    except Exception as e:errors.append(type(e).__name__)
thread=threading.Thread(target=feed);thread.start()
delta=p.stdout.read(12582913)
keep=len(delta)<=12582912
count=len(delta)
while more:=p.stdout.read(262144):count+=len(more)
thread.join()
assert p.wait()==0 and not errors
res=dict(baseRevision=446,targetRevision=445,room=a['room'],baseSha256=a['archiveSha256'],targetSha256=expected.hexdigest(),
        nativeZipBytes=target.stat().st_size,deltaBytes=count,remoteVerified=False)
if keep:
    result=subprocess.Popen(['zstd','-q','-d','--memory=384MB','--patch-from='+str(base),'-c','-'],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
    def supply():
        with result.stdin:result.stdin.write(delta)
    t=threading.Thread(target=supply);t.start()
    restored=hashlib.sha256();size=0
    while block:=result.stdout.read(262144):restored.update(block);size+=len(block)
    t.join()
    assert result.wait()==0 and size==target.stat().st_size and restored.digest()==expected.digest()
    dir=w/'history-delta';dir.mkdir(exist_ok=True)
    path=dir/'r445.zstdpatch'
    if not path.exists():
        with path.open('xb') as out:out.write(delta)
    assert hashlib.file_digest(path.open('rb'),'sha256').digest()==hashlib.sha256(delta).digest()
    res.update(restoredBytes=size,restoredSha256=restored.hexdigest(),roundTrip=True,deltaSha256=hashlib.sha256(delta).hexdigest())
res['seconds']=round(time.monotonic()-t0,3)
(w.parent/'receipts/ppo/history-dedup.json').write_text(json.dumps(res,indent=2))
print('R445 native ZIP',res['nativeZipBytes'],'delta',count,'verified roundtrip',bool(res.get('roundTrip')),flush=True)
