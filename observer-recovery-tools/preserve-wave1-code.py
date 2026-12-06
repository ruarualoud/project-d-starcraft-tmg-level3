from common import *
import ctypes,time,fcntl,errno
from collections import Counter
while not all((B/(f+'-source-closure-v5.json')).is_file() and (B/(f+'-native-v5.json')).exists() for f in ('daybreak-source','daybreak-cont')):time.sleep(3)
source={}
for f in ('daybreak-source','daybreak-cont'):
 for rel,v in read(B/(f+'-source-closure-v5.json')).items():
  if rel in source:assert source[rel]['sha256']==v['sha256']
  source[rel]=v
cl=ctypes.CDLL(None,use_errno=True).clonefile
sz=0;checked=[]
with (P/'build/starcraft-storage-migration/locks/healthy-read-window.lock').open('a') as s:
 fcntl.flock(s,fcntl.LOCK_EX)
 for rel,v in source.items():
  src=Path(v['original']);dest=Path(v['designatedCopy']);dest.parent.mkdir(mode=0o700,exist_ok=True,parents=True)
  if not dest.exists() and cl(os.fsencode(src),os.fsencode(dest),0):raise OSError(ctypes.get_errno(),'APFS code snapshot')
  h=hashlib.sha256()
  with dest.open('rb',buffering=0) as f:
   todo=dest.stat().st_size
   while todo:
    n=min(262144,todo);time.sleep(n/(4*2**20));data=f.read(n);assert len(data)==n;h.update(data);todo-=n;sz+=n
  assert h.hexdigest()==v['sha256'];checked.append(rel)
dump(B/'wave1-source-code.json',{'files':len(checked),'bytes':sz,'source':'hashes from actual Node module loader, validated against independent APFS files','manifest':source,'physicalRoot':str(B/'frozen-wave1-code'),'sameVolume':True})
print(len(checked),sz)
