import ctypes as C,os,stat,struct
from pathlib import Path
class Attr(C.Structure):
 _fields_=[('n',C.c_uint16),('reserved',C.c_uint16)]+[(s,C.c_uint32) for s in ['common','vol','dir','file','ext']]
lib=C.CDLL(None,use_errno=True);get=lib.getattrlist;get.argtypes=[C.c_char_p,C.POINTER(Attr),C.c_void_p,C.c_size_t,C.c_ulong];get.restype=C.c_int
def private_size(p):
 sel=Attr(5,0,0x80000000,0,0,0,8);out=C.create_string_buffer(128)
 if get(os.fsencode(p),C.byref(sel),out,len(out),0x20)!=0:raise OSError(C.get_errno(),'getattrlist')
 n,c,v,d,f,ext=struct.unpack_from('<6I',out.raw)
 if n<32 or not ext&8:raise ValueError((n,ext))
 return struct.unpack_from('<Q',out.raw,24)[0]

import datetime,json,hashlib,sqlite3,subprocess,tarfile,time,sys
cwd=Path.cwd(); base=cwd/'build/starcraft-r27-oss-restore-20261206'; m=cwd/'build/starcraft-storage-migration'; rec=m/'receipts/ai-new'
import fcntl
own=(m/'locks/cleanup-five.lock').open('a')
fcntl.flock(own,fcntl.LOCK_EX)
if (rec/'cleanup-final.json').is_file():
 assert json.loads((rec/'cleanup-final.json').read_bytes())['removed']==5
 raise SystemExit(0)
read=lambda f:json.loads(f.read_bytes())
def digest(f):
 with f.open('rb') as h:return hashlib.file_digest(h,'sha256').hexdigest()
def stamp():return datetime.datetime.now().astimezone().isoformat()
def free():
 v=os.statvfs(base); return v.f_bavail*v.f_frsize
def meta(f):
 t=f.lstat();return (t.st_dev,t.st_ino,t.st_mtime_ns,t.st_size,t.st_nlink)
seal=read(base/'sealed.public.json'); ret=read(base/'restore-verified.public.json'); remote=read(base/'oss-roundtrip.public.json')
chain=read(base/'player1-signed-chain.public.json')
assert len(chain)==27 and chain==read(base/'player2-signed-chain.public.json')
assert all(v['verifiedSignatures']==27 and v['stateHash']==chain[-1]['postStateHash'] for v in ret['seats'].values())
cipher='sc-r27-fd35bb94.tar.gpg'
paths=['cloud-return/'+cipher,'replay-player1-Ve4q1P','replay-player2-3YAo2k','operations/replay-player1-IgD39P','operations/replay-player2-g6wE8M']
refs=read(cwd/'build/starcraft-preservation-audit-20261206/runtime-and-capacity.json')['releaseAfterVerification']['r27PhysicalCandidates']
targets=[base/k for k in paths];assert [str(x) for x in targets]==[r['path'] for r in refs]
keep=base/'envelope'/cipher
assert not keep.samefile(targets[0]) and digest(keep)==digest(targets[0])==seal['cipherSHA256']==remote['sha256'] and remote['cloudTransferVerified']
cmd=['gpg','--no-options','--homedir',str(cwd/'build/gr27'),'--batch','--no-tty','--no-symkey-cache','--pinentry-mode','loopback','--passphrase-file',str(base/'key/r27-openpgp.passphrase'),'--decrypt',str(keep)]
with subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL) as g:
 got={}
 with tarfile.open(fileobj=g.stdout,mode='r|') as tar:
  for i in tar:
   if i.name in ['maintenance-r27/signed-r27-room.tar.gz','maintenance-r27/files.sha256.private.json']:
    with tar.extractfile(i) as h:got[i.name]=hashlib.file_digest(h,'sha256').hexdigest()
 while g.stdout.read(1024*1024):pass
 assert g.wait()==0 and got['maintenance-r27/signed-r27-room.tar.gz']==seal['archiveSHA256'] and got['maintenance-r27/files.sha256.private.json']==ret['restoredFiles']['manifestSHA256']
details=[];snap={}
for t in targets:
 assert t.resolve()==t and t.stat().st_dev==keep.stat().st_dev
 entries=[t]
 if t.is_dir():
  entries+=list(t.rglob('*'));assert {str(x.relative_to(t)) for x in entries[1:]}=={'room.sqlite','release','release/admission.public.json','release/releases.sqlite'}
  db=sqlite3.connect((t/'room.sqlite').as_uri()+'?mode=ro&immutable=1',uri=True)
  try:
   assert db.execute('PRAGMA quick_check').fetchall()==[('ok',)]
   assert db.execute('select room_id,state_revision from sc_rooms').fetchall()==[(ret['roomId'],27)]
   rows=[j['payload'] for (z,) in db.execute('select payload_json from sc_public_journal order by sequence') if (j:=json.loads(z))['type']=='accepted_transition']
   assert len(rows)==27 and all(r['roomId']==ret['roomId'] and r['postStateHash']==q['postStateHash'] and r['journalHash']==q['journalHash'] and r['refereeSignature'] for r,q in zip(rows,chain))
   assert read(t/'release/admission.public.json')['manifest']['manifestHash']==ret['seats']['player1']['release']
  finally:db.close()
 for x in entries:
  assert x.resolve()==x and (x.is_dir() or (x.is_file() and x.stat().st_nlink==1))
  snap[x]=meta(x)
 details.append(dict(path=str(t.relative_to(base)),exclusiveFileBytes=sum(private_size(x) for x in entries if x.is_file())))
# Check named live and historical entrypoint namespaces plus the registered protection list.
project=cwd/'starcraft-tmg-level3'; live=base/'restored/cost-reviewed-stage1-20261204-01'
scope=[str(project/'packages'),str(project/'scripts'),str(project/'CURRENT_WORK.md'),str(cwd/'docs/maintenance/disk-cleanup'),str(live),str(cwd/'build/wave4-r27-fire-direction-20261206/snapshots'),str(cwd/'build/wave4-r21-shade-target-20261206/snapshots'),str(cwd/'build/wave4-offline-resume-20261204/code/packages')]
terms=['cloud-return/'+cipher]+[t.name for t in targets[1:]]
p=subprocess.run(['rg','-l','--hidden','--fixed-strings',*sum((['-e',v] for v in terms),[]),'--',*scope],capture_output=True)
assert p.returncode==1 and not p.stderr and not p.stdout,(p.returncode,p.stdout[:240],p.stderr[:200])
# Historical transfer and restore readers use the reproducible download location.
# The already-completed transfer has no open handle; a future new drill can issue a fresh GET.
linkhits=[]
for folder in [live,project/'packages',project/'scripts']:
 for parent,dirs,names in os.walk(folder):
  for name in dirs+names:
   path=Path(parent)/name
   if path.is_symlink() and any(path.resolve().is_relative_to(t) for t in targets):linkhits.append(str(path))
assert not linkhits
def checkhandles():
 h=subprocess.run(['/usr/sbin/lsof','-nP','-t','--',*map(str,snap)],capture_output=True)
 assert h.returncode==1 and not h.stdout.strip() and not h.stderr.strip(),(h.returncode,h.stdout[:100],h.stderr[:160])
checkhandles()
proof={'startedAt':stamp(),'scope':'five exact plan paths','retainedCipherSHA256':digest(keep),'retainedCloudVerified':True,'authenticatedDecrypt':got,'files':details,'incomingLiveReferences':0,'symbolicReferences':0,'openHandles':0,'historicalReaders':['oss-roundtrip.py creates cloud-return','restore.py consumes the returned object for a fresh restore'],'room':ret['roomId'],'oldAndReturnedSeatProofsVerified':True}
(rec/'cleanup-preflight.json').write_text(json.dumps(proof,indent=2))
assert ret['filesReverifiedAfterBothReplays']==918 and ret['object']['cloudTransferVerified'] and ret['restoredFiles']['authenticatedDecryption']
for side in ('player1','player2'):
 prior=read(base/(side+'-replay.public.json')); assert prior==ret['seats'][side] and not prior['checkpointUsed'] and prior['roomId']==ret['roomId'] and prior['stateHash']==chain[-1]['postStateHash']
full=read(base/'restored/payload/maintenance-r27/files.sha256.private.json'); assert len(full)==918
for name,expected in full.items():
 obj=live/name;assert obj.stat().st_size==expected['size'] and digest(obj)==expected['sha256']
for f,e in snap.items():assert meta(f)==e
checkhandles()
log=rec/'cleanup-committed.jsonl'
assert not log.exists()
before=free()
with log.open('x') as l:
 for t,row in zip(targets,details):
  if t.is_file():t.unlink()
  else:
   for n in ['room.sqlite','release/releases.sqlite','release/admission.public.json']:(t/n).unlink()
   (t/'release').rmdir();t.rmdir()
  l.write(json.dumps({**row,'removed':not t.exists(),'time':stamp()})+'\n');l.flush();os.fsync(l.fileno())
os.sync() if hasattr(os,'sync') else None
after=free();proof.update(removed=sum(not x.exists() for x in targets),fileExclusiveBytes=sum(q['exclusiveFileBytes'] for q in details),volumeAvailableBefore=before,volumeAvailableAfter=after,volumeAvailableDelta=after-before,finishedAt=stamp())
(rec/'cleanup-final.json').write_text(json.dumps(proof,indent=2));print('CLEANED',proof['removed'],proof['fileExclusiveBytes'],after-before,after,flush=True)

