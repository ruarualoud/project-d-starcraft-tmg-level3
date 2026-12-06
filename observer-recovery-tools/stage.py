from common import *
import subprocess,tarfile,gzip,io,shutil
os.umask(0o077)
route=P/'build/starcraft-storage-migration'
i=route/'intake/old-table-observer'
g=B/'public-recipient-gnupg';g.mkdir(mode=0o700,exist_ok=True)
mode=sys.argv[1]; batch=B.name+'-'+mode
dest=i/(batch+'.tar.gz.gpg');req=i/(batch+'.request.json')
if mode in ('old-original-player2','old-original-observer-frozen') and (route/'receipts/old-table-observer/healthy-small-10.json').exists():print('This same job uses the allocated single-stream small window');sys.exit(0)
if dest.exists() or req.exists():raise SystemExit('existing dispatch: do not duplicate')
files={}
if mode=='index':
 for f in (B/'old-evidence').glob('*.json'):files['old-evidence/'+f.name]=f
 for n in ['wave1-snapshot.json','wave1-cloned-files.json','common.py','restore-old.py','snapshot.py','old-snapshot.py','verify-reports.py']:files[n]=B/n
 for name in ['audit-authority.json','audit-seat-payloads.json','audit-seats.json','verified-backup.json']:
  files['prior/'+name]=A/name
 f=P/'docs/maintenance/disk-cleanup/2026-12-06_01-32-58+0800-observer-protected-paths.tsv';files['dependencies/'+f.name]=f
elif mode.startswith('old-'):
 group=mode[4:];base=B/'old-evidence';f=base/(group+'.manifest.json');files[group+'.manifest.json']=f
 for v in read(f):
  if Path(v['path']).name=='host.private.json':continue  # Kept in separate restricted host custody; retain its hash/reference.
  for h in v['chunks']:
   rel='chunks/'+h[:2]+'/'+h[2:];files[rel]=base/rel
elif mode=='accepted-plans-and-local-proofs':
 for s in ['player1','player2']:
  n='accepted-original/'+s+'/snapshot.json';files[n]=B/n
 for n in ['accepted-original-bindings.json','accepted-original-receipts.json','shared-bindings.json','official-r4.json','original-chain.json','external-comparison.json','external-files.json','candidate-inventory.json','wave1-rule-dependencies.json','wave1-report-restore.json','wave1-images.json','wave1-room-shards.json','additional-evidence/nov10-known-gap.json']:
  files[n]=B/n
 for f in B.glob('*-chain.json'):files[f.name]=f
elif mode=='report-deliverables':
 for d in reports:
  for f in (W/d).iterdir():
   if f.is_file():files[str(f.relative_to(W))]=f
 for n in ['wave1-images.json','wave1-report-restore.json']:files[n]=B/n
elif mode in ['daelaam-images','daybreak-images']:
 game=read(W/reports[0]/'战报核对数据.json')['battles']['Daelaam' if mode.startswith('daelaam') else 'Daybreak']
 for row in game['actions']:
  rel=Path(row['dir']).relative_to(I)/row['screenshot'];files[str(rel)]=W/rel
elif mode=='bindings-and-receipts':
 for name in ['shared-bindings.json','external-comparison.json','separate-seat-audit.json','heads.json','candidate-inventory.json','wave1-cross.json','wave1-source-code.json','accepted-original-receipts.json','wave1-rule-dependencies.json','wave1-report-restore.json']:
  files[name]=B/name
 for f in B.glob('*-chain.json'):files[f.name]=f
 for f in B.glob('*-native.json'):files[f.name]=f
else:raise ValueError(mode)
if (route/'receipts/old-table-observer/capacity-06.json').exists() and sum(f.stat().st_size for f in files.values())>8*2**20:
 print('Registered hold for separate capacity allocation:',mode);sys.exit(79)
if shutil.disk_usage(i).free < sum(f.stat().st_size for f in files.values())+650*2**20:raise SystemExit('insufficient live free space for batch')
with dest.open('xb') as out:
 proc=subprocess.Popen(['gpg','--batch','--no-options','--homedir',str(g),'--no-auto-key-locate','--no-tty','--compress-algo','none','--recipient-file',str(route/'crypto/recipients.asc'),'--encrypt','--output','-'],stdin=subprocess.PIPE,stdout=out,stderr=subprocess.DEVNULL)
 manifest=[]
 try:
  with gzip.GzipFile(fileobj=proc.stdin,mode='wb',compresslevel=1,mtime=0) as gz:
   with tarfile.open(fileobj=gz,mode='w|',format=tarfile.PAX_FORMAT) as tar:
    for path,f in sorted(files.items()):
     h=hashfile(f);info=tarfile.TarInfo(path);info.size=f.stat().st_size;info.mode=0o600
     with f.open('rb') as fd:tar.addfile(info,fd)
     manifest.append([path,info.size,h])
    data=json.dumps(manifest,separators=(',',':')).encode();info=tarfile.TarInfo('archive-sha256.json');info.size=len(data);info.mode=0o600;tar.addfile(info,io.BytesIO(data))
 finally:proc.stdin.close()
 if proc.wait()!=0:raise RuntimeError('encryption failed')
h=hashfile(dest);dump(req,{'plan':'de0a7958','seat':'old-table-observer','batch':batch,'batchId':batch,'category':mode,'cipherPath':str(dest),'cipherSha256':h,'sha256':h,'bytes':dest.stat().st_size,'cipherBytes':dest.stat().st_size,'manifestPrefix':'starcraft/v1/manifests/old-table-observer/','privateManifestSha256':hashlib.sha256(data).hexdigest(),'entries':len(manifest),'request':'upload, independent readback, decrypt and verify archive-sha256.json; report immutable object keys and hashes'})
print(batch,len(manifest),dest.stat().st_size)
