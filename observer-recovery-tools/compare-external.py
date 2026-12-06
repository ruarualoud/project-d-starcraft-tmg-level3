from common import *
import sqlite3,collections,re
m=B/'old-evidence'
proof=[];missing=[];diff=[];extra=[];errs=[]; same=0
dest=B/'external-deltas';dest.mkdir(mode=0o700,exist_ok=True)
prefixes=[('original',root+'/rooms/'+O),('preparing',root+'/rooms/'+O+'.preparing-4ee56b1e-ff0c-4609-82ac-60e50a827a0b'),('restart',root+'/restarts/r0-official-zone-20261203/rooms/'+R)]
for label,prefix in prefixes:
 ds={x['path']:x for f in m.glob('*.manifest.json') for x in read(f) if x['path'].startswith(prefix+'/')}
 p=E/prefix; found=set()
 for cur,dirs,files in os.walk(p,onerror=lambda e:errs.append([label,'tree',e.errno])):
  dirs[:]=[s for s in dirs if not s.startswith('._')]
  for n in files:
   if n.startswith('._'):continue
   src=Path(cur)/n; name=str(src.relative_to(E));found.add(name)
   try:
    a=src.stat(); h=hashfile(src);z=src.stat()
    assert (a.st_size,a.st_mtime_ns)==(z.st_size,z.st_mtime_ns)
    expected=ds.get(name,{}).get('sha'); different=h!=expected
    proof.append([label,name,a.st_size,h,expected])
    if different:
     (extra if expected is None else diff).append(name)
     out=dest/name;out.parent.mkdir(parents=True,exist_ok=True)
     import shutil
     with out.open('xb') as dst,src.open('rb') as stream:shutil.copyfileobj(stream,dst)
     assert hashfile(out)==h
    else:same+=1
   except (OSError,ValueError,AssertionError) as e:errs.append([label,name,str(getattr(e,'errno','read changed'))])
 missing.extend(sorted(set(ds)-found))
dump(B/'external-files.json',proof)
dump(B/'external-comparison.json',{'matches':same,'perCandidate':dict(collections.Counter(v[0] for v in proof)),'different':diff,'additional':extra,'missing':missing,'ioErrors':errs})
print('same',same,'different',len(diff),'extras',len(extra),'missing',len(missing),'ioErrors',len(errs))
