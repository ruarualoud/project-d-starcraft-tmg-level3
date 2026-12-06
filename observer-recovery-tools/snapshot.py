from common import *
import ctypes,stat
os.umask(0o077)
clone=ctypes.CDLL(None,use_errno=True).clonefile
clone.argtypes=[ctypes.c_char_p,ctypes.c_char_p,ctypes.c_uint32];clone.restype=ctypes.c_int
def mark(f):
 s=f.lstat();return (s.st_dev,s.st_ino,s.st_size,s.st_mtime_ns)
rows=[];issues=[]
for rel in reports+sources+forks+previous:
 d=I/rel;target=W/rel
 target.mkdir(parents=True,exist_ok=False)
 for cur,dirs,names in os.walk(d,followlinks=False):
  cp=Path(cur);dst=W/cp.relative_to(I);dst.mkdir(parents=True,exist_ok=True)
  for n in dirs[:]:
   if (cp/n).is_symlink():issues.append((str((cp/n).relative_to(I)),'linked directory'));dirs.remove(n)
  for n in names:
   p=cp/n;q=dst/n;before=mark(p)
   if p.is_symlink():issues.append((str(p.relative_to(I)),'linked file retained as link'))
   if clone(os.fsencode(p),os.fsencode(q),0)!=0: raise OSError(ctypes.get_errno(),'clonefile failed',str(p.relative_to(I)))
   after=mark(p);copy=mark(q)
   if before!=after or copy[1]==before[1] or before[2]!=copy[2]:raise ValueError('clone source changed or shared inode '+str(p.relative_to(I)))
   rows.append([str(p.relative_to(I)),before[1],copy[1],copy[2],before[3]])
dump(B/'wave1-cloned-files.json',rows)
dump(B/'wave1-snapshot.json',dict(count=len(rows),logicalBytes=sum(v[3] for v in rows),linkedOrSkipped=issues,method='APFS clonefile, distinct inode, original path and metadata before/after',roots=reports+sources+forks+previous))
print('snapshot',len(rows),'entries; links',len(issues))
