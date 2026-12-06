from common import *
import collections,time
capped=len(sys.argv)>1 and sys.argv[1]=='capped'
if (B/'wave1-cross.json').exists() or (not capped and (B/'local-tail-scheduled.json').exists()):sys.exit(0)
def cappedRead(f):
 data=bytearray();n=f.stat().st_size
 with f.open('rb',buffering=0) as source:
  while len(data)<n:
   size=min(262144,n-len(data))
   if capped:time.sleep(size/(4*2**20))
   v=source.read(size);assert len(v)==size;data.extend(v)
 return data
from PIL import Image
ids={'daelaam-source':sources[0],'daybreak-source':sources[1],'daelaam-cont':forks[0],'daybreak-cont':forks[1]}
q=read(B/'wave1-report-restore.json');out={};z=json.loads(cappedRead(W/reports[0]/'战报核对数据.json'))
for j,c in enumerate(['Daelaam','Daybreak']):
 key=c.lower();cr={}
 for typ,rel in [('source',sources[j]),('cont',forks[j])]:
  d=W/rel;chain=read(B/(key+'-'+typ+'-chain.json'));raw=cappedRead(d/'actions.ndjson').splitlines();rows=[json.loads(t) for t in raw if t]
  assert len(rows)==chain['revision'];assert chain['ed25519Reverified']
  for row,head in zip(rows,chain['heads'][1:]):
   assert row['postStateRevision']==head['revision'] and row['postStateHash']==head['stateHash'] and row['receiptHash']==head['journalHash'] and row['replayMatchesCurrent'] is True
  if typ=='cont':
   src=read(B/(key+'-source-chain.json'));f=read(d/'fork-receipt.json');boundary=f['sourceStateRevision'];assert f['sourceMatchBindingHash']==src['bindingHash'] and f['sourceStateHash']==src['heads'][boundary]['stateHash'] and f['sourceJournalHeadHash']==src['heads'][boundary]['journalHash']
   assert f['targetMatchBindingHash']==chain['bindingHash'] and f['targetStateHash']==chain['heads'][0]['stateHash'] and f['targetRulesRuntimeHash']==chain['runtime']['runtimeHash']
   cr['reportIncludes']=len(z['battles'][c]['actions']);cr['sourceBoundary']=boundary;cr['sourceRevExcluded']=list(range(boundary+1,src['revision']+1))
  cr[typ]={'roomId':chain['id'],'stateHash':chain['stateHash'],'revision':chain['revision'],'journalHash':chain['heads'][-1]['journalHash'],'bindingHash':chain['bindingHash'],'ed25519':True,'historicalReplayResultReconciled':len(rows)}
 out[c]=cr
dump(B/'wave1-cross.json',out)
