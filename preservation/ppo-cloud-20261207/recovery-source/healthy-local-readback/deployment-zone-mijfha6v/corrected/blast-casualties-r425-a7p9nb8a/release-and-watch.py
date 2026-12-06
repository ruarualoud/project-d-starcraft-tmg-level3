import datetime,hashlib,json,os,sqlite3,subprocess,sys,time,zipfile
from pathlib import Path
d,room,state,archives,root=map(Path,sys.argv[1:6])
name=room.name
def read(file):return json.loads(file.read_bytes())
def sha(file):
 with file.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def save(name,out):
 with (d/name).open('x') as f:json.dump(out,f,indent=2);f.write('\n')
def now():return datetime.datetime.now().astimezone().isoformat()
def latest(n):
 # While the failed match is parked, the last writer has checkpointed and removed its WAL.
 # During live play always use normal SQLite locking and visibility.
 immutable=(room/'failure.public.json').is_file() and not (room/'room.sqlite-wal').exists()
 with sqlite3.connect((room/'room.sqlite').as_uri()+('?mode=ro&immutable=1' if immutable else '?mode=ro'),uri=True) as db:
  head=db.execute('select state_revision from sc_rooms where room_id=?',(name,)).fetchone()[0]
  if head<n:return head,None
  row=db.execute('select payload_json from sc_public_journal where room_id=? and sequence=?',(name,n+1)).fetchone()
  entry=json.loads(row[0]);rec=entry['payload'];assert entry['type']=='accepted_transition' and rec['postStateRevision']==n
  return head,rec
proof=read(d/'verification.public.json');src=read(d/'restored.public.json');failure=room/'failure.public.json'
assert proof['room']==src['room']==name and proof['seed']==2101
assert proof['postRevision']==426 and proof['previousDraws']==425
assert proof['independentNativeReplay'] and proof['bothSeatsAudited'] and proof['revision']==425
assert proof['action']=='choose_blast_template_casualties' and proof['casualtyCount']==2 and proof['removedSelectedModels']
assert proof.get('productionModuleReadback') is True
assert all(sha(root/key)==value for key,value in proof['sourceHashes'].items())
assert proof['probabilities'] and len(proof['probabilities'])==6
local_route=state/name/'archive-route.public.json'
if local_route.is_file():assert read(local_route)['archiveRoot']==str(archives)
head,rec=latest(425);ack=read(state/name/'confirmed.public.json')
assert ack==read(archives/(ack['file']+'.verified.json')) and ack['room']==name and ack['revision']==head==425
assert ack['sha256']==src['archiveSha256'] and src['receiptHash']==proof['receiptHash']==ack['receiptHash']==rec['journalHash']
assert src['stateHash']==proof['stateHash']==ack['stateHash']==rec['postStateHash']
assert sha(archives/ack['file'])==ack['sha256']
with zipfile.ZipFile(archives/ack['file']) as z:members=json.loads(z.read('backup.public.json'))['membersSha256']
same={k:sha(room/k) for k in ['samples.ndjson','behavior-checkpoint.json','scope.json','authority.json','roster-pair.json','runtime.json']}
assert all(members[k]==v for k,v in same.items()) and same['samples.ndjson']==proof['originalSamplesSha256']
assert sha(failure)==sha(d/'failure.public.json') and read(failure)['sampledDecisions']==425
parentpid=read(Path(sys.argv[6])/'post-boot-launch.public.json')['pid'];parent=subprocess.check_output(['ps','-p',str(parentpid),'-o','command='],text=True)
assert 'run-starcraft-roster-family-search.mjs' in parent and '--keepRoom='+name in parent
logical=(root/'build'/'ppo-v31'/'roster-families-01-deployment-zone-v1'/'games'/ack['job']/name)
assert logical.resolve()==room.resolve()
for line in subprocess.check_output(['ps','-axo','ppid=,command='],text=True).splitlines():
 parts=line.strip().split()
 if parts and parts[0]==str(parentpid) and any(a.endswith('/run-starcraft-ppo-v31.mjs') for a in parts):
  assert '--resume='+str(logical) not in parts and '--out='+str(logical.parent) not in parts

kept=failure.with_name('failure-r425-'+sha(failure)+'.resolved.public.json');assert not kept.exists()
save('release.public.json',{'room':name,'revision':head,'receipt':ack['receiptHash'],'stateHash':proof['stateHash'],'archivedPrefixSha256':proof['originalSamplesSha256'],'checkedMembers':same,'archiveSha256':ack['sha256'],'sourceHashes':proof['sourceHashes'],'originalFailure':kept.name,'expectedPostStateHash':proof['postStateHash'],'parent':parentpid,'seed':2101,'at':now(),'trainingTruth':False})
failure.rename(kept)
print('restored original room to existing queue',flush=True)
while True:
 try:head,record=latest(426)
 except sqlite3.OperationalError:
  if failure.exists():raise
  time.sleep(5);continue
 ack=read(state/name/'confirmed.public.json')
 if head>=426 and ack['revision']>=426 and (room/'samples.ndjson').stat().st_size>(Path(src['restoredRoom'])/'samples.ndjson').stat().st_size:break
 if failure.exists():raise RuntimeError('original room reported a new failure')
 time.sleep(10)
if ack['revision']!=426:
 receipts=list(archives.glob('by-room/'+name+'/block-*/steps-*/'+name+'-r000426-*.zip.verified.json'));assert len(receipts)==1;ack=read(receipts[0])
with (room/'samples.ndjson').open('rb') as f:
 prefix=hashlib.sha256()
 for i in range(425):prefix.update(next(f))
 s=json.loads(next(f))
assert prefix.hexdigest()==proof['originalSamplesSha256'] and s['stateRevision']==425 and s['stateHash']==proof['stateHash']
assert record['journalHash']==ack['receiptHash'] and record['postStateHash']==proof['postStateHash']==ack['stateHash']
assert record['action']['sideKey']==s['toPlay']==proof['actor'] and s['actionKey']==proof['chosenKey']
assert s['rngAfter']==proof['rngAfter'] and s['proposal']==proof['proposal'] and s['probabilities']==proof['probabilities'] and s['legalSpaceHash']==proof['legalSpaceHash']
assert record['postStateRevision']==426
save('live-r426.public.json',{'room':name,'revision':426,'stateHash':record['postStateHash'],'receipt':record['journalHash'],'external':str(archives/(ack['file']+'.verified.json')),'prefixSha256':prefix.hexdigest(),'identicalNativeBranch':True,'originalSeed':2101,'sameSample':True,'events':[e['type'] for e in record['events']],'verifiedAt':now(),'countsAsCampaignMatch':False,'trainingTruth':False});print('original r426 and external backup verified',flush=True)