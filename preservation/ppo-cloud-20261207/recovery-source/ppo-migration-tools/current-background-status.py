"""Count each canonical migration batch once and separate worker observations from immutable evidence."""
import json,os,tempfile
from datetime import datetime,timezone
from pathlib import Path
w=Path(__file__).resolve().parent;b=w.parent;r=b/'receipts/ppo'
get=lambda p:json.loads(p.read_bytes())
registered=[get(p) for p in (b/'intake/ppo').glob('*.request.json')]
hf=get(r/'hf-fixed-results.json');ab=get(r/'cloud-latest.json')
fixed={};staging=[];waiting=[];ossCount=hfCount=0
for x in registered:
    n=x['batch'];f=hf.get(n) or (ab['preservation'] if n=='ppo-original-game-b-r136' else None)
    oss=r/(n+'.oss-restored.json')
    if f or oss.exists():
        if f:
            assert f['fullGetVerified'] and f['sha256']==x['cipherSha256'] and f['bytes']==x['bytes']
            hfCount+=1
        if oss.exists():ossCount+=1
        fixed[n]=x['bytes']
    elif (r/'hf-transfers'/(n+'.staging.json')).exists():staging.append(n)
    else:waiting.append(n)
archive=get(r/'cloud-archive-final.json');retry=get(r/'ppo-legacy-r446-01.cloud-retry.json');transfer=get(r/'r446-background.json')
hist=get(r/'historical-queue.json')
games={'originalA':{'thread':'6b12a61b-1324-83ea-a6e8-8a94ddbd0037','room':ab['A']['room'],'revision':406,'terminal':True,'scores':[0,5],'samples':406,'fixedArchive':archive,'freshProcessHeartbeat':False,'coldIndependentTwoSeats':'no complete receipt obtained'},
       'originalB':{'thread':'6b12bee4-d044-83e9-a5d1-9705689d7002','room':ab['B']['room'],'revision':136,'lastVerifiedState':'paused','lastVerifiedWriterRunning':False,'lastVerifiedQueue':0,'freshProcessHeartbeat':False,'fixedCheckpoint':ab['B']['commit'],'fixedRecoveryEnvelope':ab['preservation']['fixedCommit']}}
archiveWork={'thread':'6b152296-584c-83ea-a6a5-46f6f4bcf037','workerRun':retry['workerRun'],'latestConfirmedLiveReplyUtc':retry['receivedUtc'],'confirmedBy':'new encrypted rolling-slot response and full fixed-object GET','lastSlot':retry['slot']}
intake=b/'receipts/ai-new/ai-offline-reports-02.hf-fixed.json'
for seat in ('ai-new','wave3'):
    for receipt in (b/'receipts'/seat).glob('*.hf-fixed.json'):
        row=get(receipt)
        if row.get('workerRun')==archiveWork['workerRun'] and row['slot']>archiveWork['lastSlot']:
            archiveWork.update(latestConfirmedLiveReplyUtc=row['verifiedAt'],lastSlot=row['slot'])
out={'asOfUTC':datetime.now(timezone.utc).isoformat(),'plan':'de0a7958','registeredPPO':dict(declared=len(registered),verifiedObjects=len(fixed),verifiedBytes=sum(fixed.values()),verifiedHF=hfCount,verifiedOSS=ossCount,stagedOnly=staging,queuedWithoutRemote=waiting),'games':games,'archiveWorker':archiveWork,'backgroundTransfer':transfer,
     'controller':{'method':'read_thread, wait_threads, send_message_to_thread and codex cloud status','durableRead':'host unavailable on direct read and wait; no readable local match; CLI task status returned not found','authorizedHangzhouSignerOnTheseWorkers':'unconfirmed','activeTransport':'existing signed private HF archive worker'},
     'aiFirstFixed':get(b/'receipts/ai-new/hf-fixed-results.json').get('ai-trial-public-20261207'),'aiSupplement':get(intake) if intake.is_file() else None,
     'history':{'inventoryOnlyPaths':hist['files'],'inventoryPreDedupBytes':hist['bytesBeforeDedup'],'submittedThisWindow':hist['submittedToWorker'],'newCompleteMigrationClaim':False},
     'ossR446':{'savedPartReceiptFiles':len(list((b/'cloud-io'/(retry['sha256']+'-ledger')).glob('*-[0-9]*.json'))),'completeGetVerified':(r/'ppo-legacy-r446-01.oss-get.json').exists(),'alternativeFixedHF':retry['commit']},
     'newGames':0,'formalTrainingRuns':0,'changedWeights':False,'historicalSourceFilesDeleted':0}
dest=r/'background-recovery.json'
with tempfile.NamedTemporaryFile(dir=r,mode='w',delete=False) as f:
    json.dump(out,f,indent=2);f.flush();os.fsync(f.fileno())
os.replace(f.name,dest)
print(out['registeredPPO'])
