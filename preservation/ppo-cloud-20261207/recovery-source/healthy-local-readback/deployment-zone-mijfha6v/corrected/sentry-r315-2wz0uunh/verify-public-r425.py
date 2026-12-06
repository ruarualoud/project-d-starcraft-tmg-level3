from pathlib import Path
import sys,json,hashlib,sqlite3,time,os,zipfile
s,d,b=map(Path,sys.argv[1:]);read=lambda p:json.loads(p.read_bytes())
j=next(x for x in read(s/'live-collectors.public.json') if x['mode']=='locked');r=j['room'];room=s/'campaign-games-active'/j['job']/r
a=b/'committed-room-archives';source=read(d/'post-boot-public-r424.public.json')
assert source['room']==r and source['revision']==424
def signed(n):
 with sqlite3.connect((room/'room.sqlite').as_uri()+'?mode=ro',uri=True,timeout=5) as db:
  row=db.execute('select payload_json from sc_public_journal where room_id=? and sequence=?',(r,n+1)).fetchone()
 if not row:return None
 rec=json.loads(row[0])['payload'];assert rec['postStateRevision']==n and rec['refereeSignature'];return rec
def index(n):
 files=(a/'by-room'/r/'block-0003'/'steps-000417').glob(r+'-r%06d-'%n+'*.zip.verified.json')
 return next((read(f) for f in files if f.is_file()),None)
prefix=index(424);assert prefix['sha256']==source['sha256']
with zipfile.ZipFile(a/prefix['file']) as z:expected=json.loads(z.read('backup.public.json'))['membersSha256']['samples.ndjson']
while True:
 os.kill(5131,0)
 if (room/'failure.public.json').exists():raise SystemExit('public original reports a failure')
 rec=signed(425)
 if rec:break
 time.sleep(8)
assert rec['preStateHash']==source['stateHash'] and rec['preStateRevision']==424
sh=hashlib.sha256()
with (room/'samples.ndjson').open('rb') as f:
 for i in range(424):sh.update(next(f))
 sample=json.loads(next(f))
assert sh.hexdigest()==expected and sample['stateRevision']==424
assert sample['stateHash']==rec['preStateHash'] and sample['legalSpaceHash']==rec['legalSpaceHash']
assert sample['matchBindingHash']==rec['matchBindingHash'] and sample['toPlay']==rec['action']['sideKey']
assert sample['candidateOrder'][sample['actionIndex']]==sample['actionKey'] and sample['candidateProposals'][sample['actionIndex']]==sample['proposal']
result={'room':r,'seed':j['seed'],'revision':425,'previousSamples':424,'originalPrefixSha256':expected,'stateHash':rec['postStateHash'],'receiptHash':rec['journalHash'],'action':rec['action']['actionType'],'seat':sample['toPlay'],'candidates':len(sample['candidateOrder']),'events':[e['type'] for e in rec['events']],'trainingTruth':False}
with (d/'live-public-r425.public.json').open('x') as f:json.dump(result,f,indent=2)
print('public original signed',425,result['action'],flush=True)
while not (ack:=index(425)):
 time.sleep(8)
assert ack['stateHash']==result['stateHash'] and ack['receiptHash']==result['receiptHash']
with (a/ack['file']).open('rb') as stream: assert hashlib.file_digest(stream,'sha256').hexdigest()==ack['sha256']
with (d/'live-public-r425-archive.public.json').open('x') as f:json.dump({'room':r,'revision':425,'receiptHash':ack['receiptHash'],'sha256':ack['sha256'],'bytes':ack['bytes'],'verifiedAt':time.time(),'trainingTruth':False},f,indent=2)
print('public external confirmed',425,flush=True)
