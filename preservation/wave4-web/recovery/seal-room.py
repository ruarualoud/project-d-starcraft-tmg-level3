import gzip,json,os,sys,subprocess,tarfile,hashlib,io,shutil
from pathlib import Path
from datetime import datetime
os.umask(0o077)
raise SystemExit('capacity-06: awaiting an explicit follow-up allocation for the room archive')
root=Path.cwd(); w=root/'.worktrees/wave4-web/starcraft-tmg-level3'
migration=root/'build/starcraft-storage-migration'; proof=migration/'receipts/wave4-web'
stage=migration/'staging/wave4-web'; intake=migration/'intake/wave4-web'
pubkey=migration/'crypto/recipients.asc';marker=json.loads(next(proof.glob('restore-v31-*.json')).read_text())
room=Path(marker['source'])
assert not (room/'room.sqlite-wal').exists() and not (room/'room.sqlite-journal').exists()
def sha(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for chunk in iter(lambda:f.read(1<<20),b''):h.update(chunk)
 return h.hexdigest()
assert {p.name:sha(p) for p in room.iterdir()}==marker['sourceHashes']
batch='alarak-standard-r0-v31-01'
cipher=intake/(batch+'.tar.gz.gpg')
assert not cipher.exists()
gpg=stage/'gpg-public';gpg.mkdir(mode=0o700,exist_ok=True)
key_check=json.loads((migration/'crypto/key-check.json').read_text())
args=['gpg','--homedir',str(gpg),'--batch','--no-options']

finger=key_check['publicFingerprint']
available=subprocess.check_output(args+['--with-colons','--show-keys',str(pubkey)],text=True)
assert any(row.split(':')[9]==finger for row in available.splitlines() if row.startswith('fpr:'))
sources={'room':room,'lineups':room.parent.parent/'lineups','bindings-and-release':w/'content/source-releases/wave4-20261127','shared-export':Path((stage/'shared-pin').read_text().strip()),'battlefield-media':w/'assets/client','overlay':stage/'overlay','receipts':stage/'archive-receipts'}
(stage/'archive-receipts').mkdir(exist_ok=True)
for name in ['binding-candidates-41.json','protected-room-inventory.json','shared-fixed-entry.json','representative-binding.json','representative-two-seat-replay.json','original-build-consumer-routes.json',Path(marker['run']).name+'.json']:
 shutil.copy2(proof/name,stage/'archive-receipts'/name)
# Keep a private manifest of each payload. Source paths never leave the encrypted container.
members={}
for key,p in sources.items():
 for f in sorted(p.rglob('*')):
  if f.is_symlink():raise ValueError(f'Linked input {f}')
  if f.is_file():members[key+'/'+str(f.relative_to(p))]=f
manifest={};payload=intake/(batch+'.partial')
class DigestReader:
 def __init__(self,stream):self.stream=stream;self.h=hashlib.sha256()
 def read(self,size):b=self.stream.read(size);self.h.update(b);return b
with payload.open('xb') as out:
 proc=subprocess.Popen(args+['--trust-model','always','--compress-algo','none','--encrypt','--recipient-file',str(pubkey)],stdin=subprocess.PIPE,stdout=out)
 try:
  with gzip.GzipFile(fileobj=proc.stdin,mode='wb',compresslevel=2,mtime=0) as zipped, tarfile.open(fileobj=zipped,mode='w|',dereference=True) as tar:
   for name,f in members.items():
    st=f.stat();info=tar.gettarinfo(str(f),arcname=name)
    with f.open('rb') as source:
     reader=DigestReader(source);tar.addfile(info,reader);manifest[name]={'bytes':st.st_size,'sha256':reader.h.hexdigest(),'source':str(f)}
    assert st.st_mtime_ns==f.stat().st_mtime_ns
   contents=json.dumps(dict(batch=batch,git=marker['authorityGit'],roomId=marker['roomId'],revision=0,members=manifest)).encode()
   note=tarfile.TarInfo('manifest.json');note.size=len(contents);tar.addfile(note,io.BytesIO(contents))
 finally:
  proc.stdin.close()
  if proc.wait()!=0:raise RuntimeError('GPG encryption unsuccessful')
payload.rename(cipher);digest=sha(cipher);size=cipher.stat().st_size
request=dict(plan='de0a7958',seat='wave4-web',batch=batch,batchId=batch,category='encrypted-wave4-web-room-r0-and-fixed-assets',
 cipherPath=str(cipher),path=str(cipher),cipherSHA256=digest,sha256=digest,bytes=size,cipherBytes=size,
 manifestPrefix='starcraft/v1/manifests/wave4-web/',returnPath=str(stage/(batch+'.returned.gpg')),
 request='请代传并独立 GET，回填对象键、版本与整包 SHA256。用已分配恢复私钥核验 manifest.json 及房库；独立 GET 需保留供本席恢复校验。')
req=intake/(batch+'.request.json');tmp=req.with_suffix('.tmp');tmp.write_text(json.dumps(request,ensure_ascii=False,indent=2)+'\n');tmp.rename(req)
print(json.dumps(dict(cipher=str(cipher),bytes=size,sha256=digest,members=len(members))))
