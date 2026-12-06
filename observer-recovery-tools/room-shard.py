from common import *
import gzip,tarfile,io,subprocess,shutil,fcntl
os.umask(0o077)
route=P/'build/starcraft-storage-migration'
intake=route/'intake/old-table-observer'
labels={'daelaam-source':sources[0],'daelaam-cont':forks[0],'daybreak-source':sources[1],'daybreak-cont':forks[1]}
window=48*2**20
rows=[]
for label,rel in labels.items():
 d=W/rel
 keep=['room.sqlite','room.sqlite-wal','room.sqlite-shm','actions.ndjson','decision-pregame-snapshot.json','fork-provenance.json','fork-receipt.json','report.json','memory-handoff-receipt.json','memory-source-lock.json','checkpoint.json']
 for name in keep:
  f=d/name
  if not f.is_file():continue
  size=f.stat().st_size
  for n,off in enumerate(range(0,max(1,size),window)):
   rows.append({'room':label,'originalRelativePath':str(f.relative_to(W)),'fileBytes':size,'offset':off,'length':min(window,size-off),'batch':B.name+'-'+label+'-'+name.replace('.','-')+'-'+str(n+1).zfill(3)})
if sys.argv[1]=='plan':
 side=B/'wave1-room-shards.json'
 if side.exists():assert read(side)['entries']==rows
 else:dump(side,{'plan':'de0a7958','method':'restore original bytes to named files at exact offsets in empty directory, verify every part and final signed room; protected runner/authority credentials stay in separate restricted custody','entries':rows})
 print('planned',len(rows));sys.exit()
i=int(sys.argv[1]);r=rows[i];dest=intake/(r['batch']+'.tar.gz.gpg');req=intake/(r['batch']+'.request.json')
if req.exists():sys.exit(0)
if (route/'receipts/old-table-observer/capacity-06.json').exists():raise SystemExit(79)
if dest.exists():raise SystemExit('partial cipher needs reconciliation')
if shutil.disk_usage(B).free<max(1280*2**20,650*2**20+r['length']*3):raise SystemExit(79)
with (W/r['originalRelativePath']).open('rb') as inp:
 inp.seek(r['offset']); data=inp.read(r['length'])
assert len(data)==r['length']
hx=lambda data:hashlib.sha256(data).hexdigest()
member='payload.part'; meta=json.dumps(dict(r,rawSha256=hx(data)),separators=(',',':')).encode()
manifest=json.dumps([[member,len(data),hx(data)],['restore.json',len(meta),hx(meta)]],separators=(',',':')).encode()
with dest.open('xb') as out:
 gpg=subprocess.Popen(['gpg','--batch','--no-options','--homedir',str(B/'public-recipient-gnupg'),'--no-auto-key-locate','--no-tty','--compress-algo','none','--recipient-file',str(route/'crypto/recipients.asc'),'--encrypt','--output','-'],stdin=subprocess.PIPE,stdout=out,stderr=subprocess.DEVNULL)
 with gzip.GzipFile(fileobj=gpg.stdin,mode='wb',compresslevel=1,mtime=0) as gz:
  with tarfile.open(fileobj=gz,mode='w|') as tar:
   for name,body in [(member,data),('restore.json',meta),('archive-sha256.json',manifest)]:
    t=tarfile.TarInfo(name);t.size=len(body);t.mode=0o600;tar.addfile(t,io.BytesIO(body))
 gpg.stdin.close()
 if gpg.wait():raise RuntimeError('cipher creation failed')
digest=hashfile(dest)
dump(req,{'plan':'de0a7958','seat':'old-table-observer','batch':r['batch'],'batchId':r['batch'],'category':'wave1-room-shard','cipherPath':str(dest),'cipherSha256':digest,'sha256':digest,'bytes':dest.stat().st_size,'cipherBytes':dest.stat().st_size,'manifestPrefix':'starcraft/v1/manifests/old-table-observer/','privateManifestSha256':hx(manifest),'entries':2,'request':'private upload, independent GET, decrypt and check archive-sha256.json. Reassemble using private restore.json offsets.'})
print(r['room'],i,r['length'],flush=True)
