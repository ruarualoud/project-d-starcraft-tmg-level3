from pathlib import Path
import collections,ctypes,hashlib,json,os,stat,subprocess,sys,time,uuid
s,out=map(Path,sys.argv[1:3])
# Named completed recovery and replay test directories, all on the local data volume.
cases=['archive-index-s1v3dt33','charge-r288-mc8g94_u','collection-replay-6zatvpbg','restore-checks','shade-r317-qc_gwdgg',
       'melee-casualty-r296-1vwondrf','resume-checkpoints-q5i0flwc','trajectory-storage-0b6oyyam','completed-collection-86wkvm8h',
       'terminal-storage-Cjr20A74','cold-source-verification-7r0mgp0r']
lib=ctypes.CDLL(None,use_errno=True)
clone=lib.clonefile
clone.argtypes=[ctypes.c_char_p,ctypes.c_char_p,ctypes.c_uint32]
clone.restype=ctypes.c_int
def free():
 v=os.statvfs(s);return v.f_bavail*v.f_frsize
def digest(f):
 with f.open('rb') as stream:return hashlib.file_digest(stream,'sha256').hexdigest()
def identity(st):
 return (st.st_dev,st.st_ino,st.st_mode,st.st_uid,st.st_gid,st.st_size,st.st_mtime_ns,st.st_ctime_ns,st.st_flags,st.st_nlink)
def metadata(f):
 t=f.stat()
 xattrs=subprocess.check_output(['/usr/bin/xattr','-lx',str(f)])
 acl=subprocess.check_output(['/bin/ls','-lde',str(f)]).splitlines()[1:]
 return (t.st_mode,t.st_uid,t.st_gid,t.st_flags,hashlib.sha256(xattrs).hexdigest(),tuple(acl))
def is_open(f):
 r=subprocess.run(['/usr/sbin/lsof','-t','--',str(f)],capture_output=True)
 if r.returncode not in (0,1) or r.stderr:return True
 return bool(r.stdout.strip())
def same_bytes(a,b):
 with a.open('rb') as src,b.open('rb') as dest:
  while True:
   x=src.read(1048576);y=dest.read(1048576)
   if x!=y:return False
   if not x:return True
before=free();items=collections.defaultdict(list);device=s.stat().st_dev
for case in cases:
 base=s/case
 if base.is_symlink() or not base.is_dir() or base.stat().st_dev!=device:continue
 for root,dirs,files in os.walk(base):
  dirs[:]=[k for k in dirs if not (Path(root)/k).is_symlink() and (Path(root)/k).stat().st_dev==device]
  for name in files:
   f=Path(root)/name;t=f.lstat()
   if t.st_dev!=device or not stat.S_ISREG(t.st_mode) or t.st_nlink!=1 or t.st_size<524288:continue
   if name.endswith(('-wal','-shm','-journal','.lock')):continue
   if name.endswith('.sqlite') and any((f.parent/(name+suffix)).exists() for suffix in ('-wal','-journal')):continue
   items[t.st_size].append(f)
groups=collections.defaultdict(list);audit=[];skips=collections.Counter()
for length,files in sorted(items.items(),reverse=True):
 if len(files)<2:continue
 for f in files:
  st=f.stat();h=digest(f);m=metadata(f)
  if identity(st)!=identity(f.stat()):raise RuntimeError('old fixture changed during inventory')
  groups[length,h,m].append((f,st))
for (length,h,m),matches in groups.items():
 if len(matches)<2:continue
 ref,anchor=matches[0]
 for f,original in matches[1:]:
  if is_open(ref) or is_open(f):skips['openOrUnavailable']+=1;continue
  if identity(ref.stat())!=identity(anchor) or identity(f.stat())!=identity(original):skips['changed']+=1;continue
  if not same_bytes(ref,f):raise ValueError('hash matched but contents differed')
  temp=f.with_name('.apfs-clone-'+uuid.uuid4().hex)
  if clone(os.fsencode(ref),os.fsencode(temp),0)!=0:raise OSError(ctypes.get_errno(),'clonefile failed')
  try:
   if metadata(temp)!=m:skips['metadataDifference']+=1;continue
   os.utime(temp,ns=(original.st_atime_ns,original.st_mtime_ns))
   assert temp.stat().st_ino not in (original.st_ino,anchor.st_ino)
   assert temp.stat().st_mtime_ns==original.st_mtime_ns and digest(temp)==h and same_bytes(temp,f)
   with temp.open('rb') as stream:os.fsync(stream.fileno())
   if identity(ref.stat())!=identity(anchor) or identity(f.stat())!=identity(original) or is_open(f):skips['race']+=1;continue
   prior=free();temp.replace(f)
   assert metadata(f)==m and f.stat().st_mtime_ns==original.st_mtime_ns and digest(f)==h
   record={'source':str(ref.relative_to(s)),'file':str(f.relative_to(s)),'bytes':length,'sha256':h,'previousAllocated':original.st_blocks*512,'sourceInode':anchor.st_ino,'copiedFileInode':f.stat().st_ino,'sameContentsAndPermissions':True,'availableChangeObserved':free()-prior}
   with (out/'clone-audit.ndjson').open('a') as log:log.write(json.dumps(record)+'\n');log.flush();os.fsync(log.fileno())
   audit.append(record)
  finally:
   if temp.exists():temp.unlink() # only the new staging clone can exist here
result={'startedAvailable':before,'finishedAvailable':free(),'files':len(audit),'verifiedLogicalBytes':sum(x['bytes'] for x in audit),'originalAllocatedBytes':sum(x['previousAllocated'] for x in audit),'perReplacementAvailableDifference':sum(x['availableChangeObserved'] for x in audit),'skips':dict(skips),'cases':cases,'verify':'clonefile, complete byte comparison, SHA-256, POSIX mode/owner/group, flags, extended attributes, ACL, modification timestamp and distinct inode','finishedAt':time.time()}
with (out/'clone-summary.public.json').open('x') as stream:json.dump(result,stream,indent=2)
print(json.dumps(result))
