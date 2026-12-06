from collections import Counter
from pathlib import Path
import datetime, hashlib, json, os, sqlite3, subprocess, sys, time
work,room,mirror,archives=map(Path,sys.argv[1:5])
n=int(sys.argv[5]); expectedSeat=sys.argv[6];expectedPiece=sys.argv[7];rev=n-1; read=lambda f:json.loads(f.read_bytes())
while True:
 with sqlite3.connect((room/'room.sqlite').as_uri()+'?mode=ro',uri=True,timeout=3) as db:
  head=db.execute('select state_revision from sc_rooms where room_id=?',(room.name,)).fetchone()[0]
  if head>=n:
   jr=json.loads(db.execute('select payload_json from sc_public_journal where room_id=? and sequence=?',(room.name,n+1)).fetchone()[0]);rec=jr['payload']
   assert jr['type']=='accepted_transition' and rec['postStateRevision']==n
 ack=read(mirror/room.name/'confirmed.public.json')
 if head>=n and ack['revision']>=n:break
 if (room/'failure.public.json').exists():raise RuntimeError('original room reported a failure')
 proc=subprocess.run(['ps','-p','83668','-o','command='],capture_output=True,text=True).stdout
 if room.name not in proc:raise RuntimeError('original collector unavailable before step and archive')
 time.sleep(20)
if ack['revision']!=n:
 from glob import glob
 shard=archives/'by-room'/room.name/'block-0003'/'steps-000409';found=sorted(shard.glob(room.name+'-r'+str(n).zfill(6)+'-*.zip.verified.json'));assert len(found)==1
 ack=read(found[-1])
assert ack==read(archives/(ack['file']+'.verified.json'))
assert rec['journalHash']==ack['receiptHash'] and rec['postStateHash']==ack['stateHash']
with (room/'samples.ndjson').open('rb') as stream:
 for i,line in enumerate(stream):
  if i==rev:break
s=json.loads(line);assert s['stateRevision']==rev and s['toPlay']==rec['action']['sideKey']==expectedSeat and s['stateHash']==rec['preStateHash'] and s['legalSpaceHash']==rec['legalSpaceHash']
assert s['semantic']['actionType']==rec['action']['actionType']=='run' and s['semantic']['pieceId']==expectedPiece
choice=next(x for x in s['movementOptions'] if x['index']==s['actionIndex']);rel=choice['relationships'];assert choice['key']==s['candidateOrder'][s['actionIndex']] and choice['probability']==s['probabilities'][s['actionIndex']]
a=rec['action']
while 'sourceAction' in a:a=a['sourceAction']
p=a['spatialPlan'];event=next(e for e in rec['events'] if e['type']=='unit_run_resolved')
params=s['proposal']['parameters'];assert params['leadingModelId']==p['leadingModelId']==event['leadingModelId']
def pose(m):return (m['xMilliInches'],m['yMilliInches'],m['rotationDegrees'],m['elevation'],tuple(m['supportTerrainIds']))
expected={v['modelId']:pose(v) for v in params['placements']};expected[params['leadingModelId']]=pose(params['path'][-1])
assert expected=={m['modelId']:pose(m) for m in p['finalModelPositions']}
for raw,can in zip(params['path'],p['canonicalParameters']['path'],strict=True):assert pose(raw)==pose(can)
assert Counter(pos[:2] for pos in expected.values())==Counter((m['to']['xMilliInches'],m['to']['yMilliInches']) for m in rel['models'])
assert event['modelPositionCount']==len(expected)==len(rel['models'])>0
assert event['spatialPlanHash']==p['spatialPlanHash']
assert abs(event['distanceTravelledInches']*1000-rel['travelledMilliInches'])<=1 and event['speedAllowanceInches']*1000==rel['speedBudgetMilliInches']
assert p['fullBaseBoundaryAndSweptPathChecked'] and p['leadingModelPathAndCompleteFormationPlacementExact']
objectives=[{'ref':v['ref'],'before':v['gapMilliInches'],'after':v['projectedGapMilliInches']} for v in rel['models'][0]['objectives']]
res={'observedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'room':room.name,'revision':n,'preStateHash':rec['preStateHash'],'signedPostStateHash':rec['postStateHash'],'receipt':rec['journalHash'],'externalReceipt':str(archives/(ack['file']+'.verified.json')),'selected':s['actionIndex'],'available':len(s['candidateOrder']),'probability':choice['probability'],'sampleSha256':hashlib.sha256(line).hexdigest(),'phase':rel['phase'],'round':rel['round'],'seat':s['toPlay'],'unit':expectedPiece,'movementOptionCount':len(s['movementOptions']),'nativeEvent':event['type'],'nativePlanHash':event['spatialPlanHash'],'modelsPlaced':len(expected),'matchedIndividualModelIdsAndPoses':True,'matchedVisibleDestinations':True,'nativeDistanceInches':event['distanceTravelledInches'],'printedAllowanceInches':event['speedAllowanceInches'],'leaderObjectivesMilliInches':objectives,'liveEndCheck':False,'countsAsCampaignMatch':False,'trainingTruth':False}
with (work/('signed-run-r'+str(n)+'.public.json')).open('x') as f:json.dump(res,f,indent=2);f.write('\n')
print(json.dumps(res))
