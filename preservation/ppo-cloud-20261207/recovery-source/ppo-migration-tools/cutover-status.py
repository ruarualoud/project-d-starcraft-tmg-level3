"""Update the PPO route ledger using only source and remote verification receipts."""
from datetime import datetime,timezone
from pathlib import Path
import json,os,tempfile
w=Path(__file__).resolve().parent;b=w.parent;r=b/'receipts/ppo'
def read(p):return json.loads(p.read_bytes())
def optional(p):return read(p) if p.is_file() else None
inv=read(w/'route-inventory.json');hf=read(r/'cloud-latest.json')
data={'asOf':datetime.now(timezone.utc).isoformat(),'plan':'de0a7958','writesToLenovo':False,'oldFilesDeleted':0,
 'github':read(r/'github-protection.json'),'githubPathAuditLocal':'ppo-work/git-selection.json',
 'sourcesSharedOSS':read(r/'shared-source-coverage.json'),
 'filesystemDiscovery':{'roots':inv['roots'],'byRootLogicalPreDedup':inv['counts'],'fileErrors':inv['errors'],'aliasCount':len(inv['links']),
                        'rawFileIndex':'ppo-work/route-files.jsonl.gz','completeExternalCoverage':False},
 'privateHF':{'repo':'rualoud/starcraftai','type':'dataset','archiveA':read(r/'cloud-archive-final.json'),
              'gameB':hf['preservation'],'gameBState':hf['B'],'runtimeBase':read(r/'game-b-frozen-base.json')['fixedRuntime']},
 'ownedBatches':[],'witness':'Phase is staging until a pinned, complete remote byte comparison or existing fixed object is evidenced.',
 'collectionAndAdmission':'receipts/ppo/delivery-01.json',
 'historical':optional(r/'history-dedup.json'),'routeComplete':False}
results=optional(r/'hf-fixed-results.json') or {}
for p in sorted((b/'intake/ppo').glob('*.request.json')):
 a=read(p);n=a['batch']
 row={k:a[k] for k in ('batch','category','bytes','cipherSha256','manifestSha256')}
 row['localDecrypt']=bool(optional(r/(n+'.local-readback.json')))
 row['ossGet']=optional(r/(n+'.oss-get.json'));row['ossRestore']=optional(r/(n+'.oss-restored.json'))
 if n=='ppo-original-game-b-r136':row['fixedHF']=hf['preservation']
 elif n in results:row['fixedHF']=results[n]
 else:row['fixedHF']=None
 row['hfStaging']=optional(r/'hf-transfers'/(n+'.staging.json'))
 if not row['fixedHF'] and not row['ossRestore']:row['remotePending']=True
 data['ownedBatches'].append(row)
data['remaining']={'history':'Discoveries are logical source bytes, including restore duplicates, signed checkpoints and trial disk images. Spatial capacity is not an independent backup. Unread or unverified historical sources remain retained.',
 'nativeAIndependentTwoSeat':optional(r/'cloud-a-final.json'),'trainingRuns':0,'notes':'Select encrypted, vetted HF data; otherwise use private OSS. Account secrets excluded.'}
data['githubRecoverySources']=optional(r/'github-recovery-sources.json')
data['githubRecoveredHolds']=optional(r/'github-source-holds.json')
data['historicalQueue']=optional(r/'historical-queue.json')
data['backgroundStatus']=optional(r/'background-recovery.json')
data['r446RemoteRetry']=optional(r/'ppo-legacy-r446-01.cloud-retry.json')
data['registeredBatchCoverage']={'declared':len(data['ownedBatches']),
    'verified':sum(bool(row['fixedHF'] or row['ossRestore']) for row in data['ownedBatches']),
    'bytes':sum(row['bytes'] for row in data['ownedBatches'] if row['fixedHF'] or row['ossRestore'])}
data['latestProtectedCode']=optional(r/'github-final-archive-tools.json') or optional(r/'github-archive-tools.json')
data['crossSeatEvidence']='receipts/ppo/cross-seat-archive.json'
data['r446TwoSeatEvidence']='receipts/ppo/cold-proof-discovery.json'
dest=r/'route-cutover.json'
with tempfile.NamedTemporaryFile(dir=r,mode='w',delete=False) as out:
 json.dump(data,out,ensure_ascii=False,indent=2);out.flush();os.fsync(out.fileno())
os.replace(out.name,dest)
print('PPO cutover receipt refreshed')
