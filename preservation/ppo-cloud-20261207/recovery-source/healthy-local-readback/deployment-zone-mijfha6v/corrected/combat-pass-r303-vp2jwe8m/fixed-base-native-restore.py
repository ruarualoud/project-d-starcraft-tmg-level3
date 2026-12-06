from pathlib import Path
import hashlib,itertools,json,sys,tempfile,zipfile,subprocess,fcntl,os,struct
work,root,archives=map(Path,sys.argv[1:4]);native_code=sys.argv[4]
sys.path.insert(0,str(root/'scripts'))
from starcraft_ppo_archive_index import archive_bucket
read=lambda p:json.loads(p.read_bytes())
def sha(p):
 with p.open('rb') as f:
  if hasattr(fcntl,'F_NOCACHE'):fcntl.fcntl(f,fcntl.F_NOCACHE,1)
  return hashlib.file_digest(f,'sha256').hexdigest()
def feed(f,n=262144):
 while b:=f.read(n):yield b
trial=read(work/'fixed-base-r304-to-312.public.json')
patchfile=Path(trial['deltaPath']);room=trial['room'];assert sha(patchfile)==trial['deltaSha256']
nbase,ntarget=trial['baseRevision'],trial['targetRevision']
def lookup(n):
 refs=list((archives/archive_bucket(room,n)).glob(room+'-r%06d-'%n+'*.zip.verified.json'));assert len(refs)==1
 return read(refs[0])
base,target=lookup(nbase),lookup(ntarget)
assert base['sha256']==trial['baseArchiveSha256'] and target['sha256']==trial['targetArchiveSha256']
basefile=archives/base['file'];assert sha(basefile)==base['sha256']
with tempfile.TemporaryDirectory(prefix='official-restore-',dir=patchfile.parent) as temporary:
 tmp=Path(temporary);newfile=tmp/(room+'-r%06d-reconstructed.zip'%ntarget)
 with zipfile.ZipFile(basefile) as full,zipfile.ZipFile(patchfile) as delta,zipfile.ZipFile(newfile,'x',zipfile.ZIP_DEFLATED,compresslevel=1) as output:
  header=json.loads(delta.read('delta.public.json'));assert header['room']==room and header['baseArchiveHash']==base['sha256'] and header['targetReceipt']==target['receiptHash']
  raw=delta.read('target-backup.public.json');assert hashlib.sha256(raw).hexdigest()==header['targetManifestSha256']
  manifest=json.loads(raw);expected=manifest['membersSha256']
  for k in ['room','job','receiptHash','stateHash','revision']:assert target[k]==manifest[k]
  done=set()
  def add(name,parts):
   h=hashlib.sha256()
   with output.open(name,'w') as out:
    for part in parts:out.write(part);h.update(part)
   assert h.hexdigest()==expected[name];done.add(name)
  for k in header['retainedMembers']:
   with full.open(k) as f:add(k,feed(f))
  with full.open('samples.ndjson') as f,delta.open('samples.append') as ext:add('samples.ndjson',itertools.chain(feed(f),feed(ext)))
  def pages():
   size=header['pageSize'];count=0
   with full.open('room.sqlite') as f,delta.open('pages.bin') as patch:
    rec=patch.read(4)
    for i in range(header['pageCount']):
     data=f.read(size)
     if rec:
      assert len(rec)==4
      number=struct.unpack('>I',rec)[0];assert i<=number<header['pageCount']
      if i==number:data=patch.read(size);count+=1;rec=patch.read(4)
     assert len(data)==size;yield data
    assert not rec and count==header['changedPages']
  add('room.sqlite',pages());assert done==set(expected)
  output.writestr('backup.public.json',raw)
 repacked_hash=sha(newfile);receipt={**target,'file':newfile.name,'sha256':repacked_hash,'bytes':newfile.stat().st_size}
 ref=tmp/(newfile.name+'.verified.json');ref.write_text(json.dumps(receipt))
 cli=subprocess.run([sys.executable,str(root/'scripts/restore-starcraft-ppo-room-archive.py'),str(ref),str(tmp),str(tmp)],cwd=root,text=True,capture_output=True)
 if cli.returncode:raise RuntimeError(cli.stderr[-1800:])
 official=json.loads(cli.stdout);assert (official['revision'],official['sampleReceiptLinks'],official['sqliteIntegrity'])==(ntarget,ntarget,'ok')
 assert official['stateHash']==target['stateHash'] and official['receiptHash']==target['receiptHash']
 native=subprocess.run(['nice','-n','19','node','--input-type=module','-e',native_code,str(root),official['restoredRoom']],cwd=root,text=True,capture_output=True)
 if native.returncode:raise RuntimeError(native.stderr[-1600:])
 facts=json.loads(native.stdout);assert facts['room']==room and facts['step']==ntarget and facts['journal']==target['receiptHash'] and facts['state']==target['stateHash']
 assert [facts['seats'][k]['ownScore'] for k in ['player1','player2']]==[1,0]
out={'scope':'reconstructed logical v1 archive using only base and patch, then existing native restore CLI','originalBaseRevision':nbase,'step':ntarget,'baseSha256':base['sha256'],'deltaSha256':trial['deltaSha256'],'originalTargetZipSha256':target['sha256'],'repackedStandardZipSha256':repacked_hash,'targetZipContentsRead':False,'intermediateArchivesRead':0,'allOriginalMemberDigestsMatched':True,'sqliteIntegrity':official['sqliteIntegrity'],'sampleReceiptLinks':official['sampleReceiptLinks'],'native':facts,'liveStorageChanged':False,'trainingTruth':False}
with (work/'fixed-base-native-r312.public.json').open('x') as dst:json.dump(out,dst,indent=2);dst.write('\n')
print(json.dumps({'step':ntarget,'recoveredSamples':official['sampleReceiptLinks'],'nativeBothSeats':facts['seats']}))