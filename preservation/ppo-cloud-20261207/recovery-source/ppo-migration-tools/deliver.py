"""Summarize this PPO migration from immutable receipts on the healthy volume."""
import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path
work=Path(__file__).resolve().parent
base=work.parent
receipts=base/'receipts/ppo'
def read(path):
    return json.loads(path.read_bytes())
def subset(row, keys):
    return {k:row[k] for k in keys}
cold=read(work/'r446-frozen-policy-slice.json')
gov=read(work/'r446-admission.json')
room_fields='room revision archiveSha256 sqliteIntegrity sampleReceiptLinks stateHash receiptHash multiChoice forced probabilityRowsVerified samplePrefixSha256 encoderVersions policyIds sourceSidecarSha256 repairedSidecarSha256'.split()
legacy={}
for rev in (316,446):
    row=read(work/f'legacy-r{rev}.json')
    legacy[str(rev)]=subset(row,room_fields)
    legacy[str(rev)]['bytes']=Path(row['localArchive']).stat().st_size
    if rev==446:
        legacy['446'].update(subset(row,['budgets','scores','winner']))
    else:
        legacy['316']['originalSidecarAtRecordedPath']=row['originalSidecarPresentAtRecordedPath']
legacy['446']['fixedPolicy']=cold
legacy['446']['admission']=gov
drill=read(receipts/'r446-interrupted-retry.json')
fixed=read(receipts/'cloud-fixed-01.json')
cloud=read(receipts/'cloud-latest.json')
observer=read(work/'r319-monitor/observer.json')
assert observer['room']==cloud['A']['room']
cloud['archiveObserver']={k:observer[k] for k in ('revision','lastStatus','observedUtc','armed','finished') if k in observer}
extra=receipts/'cloud-terminal-or-boundary.json'
if extra.exists():cloud['latestBoundary']=read(extra)
if (receipts/'game-b-frozen-base.json').is_file():
    cloud['originalBRestoreBase']=read(receipts/'game-b-frozen-base.json')
for name,key in (('cloud-a-final.json','originalATerminalAudit'),('cloud-archive-final.json','fixedFinalAudit')):
    if (receipts/name).exists():cloud[key]=read(receipts/name)
batches=[]
for p in sorted((base/'intake/ppo').glob('*.request.json')):
    req=read(p)
    if req['category']=='encrypted-catalog':continue
    item=subset(req,['batch','bytes','memberCount','cipherSha256','manifestSha256','objectKey'])
    assert Path(req['ciphertextPath']).stat().st_size==item['bytes']
    for suffix,key in [('local-readback','localDecrypted'),('oss-get','ossReadback'),('oss-restored','ossRestored')]:
        proof=receipts/(req['batch']+'.'+suffix+'.json')
        item[key]=None
        if proof.is_file():
            v=read(proof)
            assert v['sha256']==req['cipherSha256'] and v['bytes']==req['bytes']
            if key=='ossReadback':
                assert v['fullIndependentGET'] and v['downloadedBytes']==req['bytes']
                item[key]=subset(v,['fullIndependentGET','downloadedBytes','newObject','repeatNewObjects','verifiedAt'])
            else:
                assert v['memberHashesVerified']==req['memberCount'] and v['manifest']==req['manifestSha256']
                if key=='ossRestored': assert v['ossGET']
                item[key]=subset(v,['memberHashesVerified','source','at'])
    batches.append(item)
assert drill['retryAdded']==0 and drill['before']==drill['after']==2
assert len(batches)>=8 and gov['weightsUpdated'] is False
catalogRequest=read(base/'intake/ppo/ppo-migration-catalog-01.request.json')
catalogGet=receipts/'ppo-migration-catalog-01.oss-get.json'
catalogRestore=receipts/'ppo-migration-catalog-01.oss-restored.json'
catalog={'key':catalogRequest['objectKey'],'cipherSha256':catalogRequest['cipherSha256'],
         'manifestSha256':catalogRequest['manifestSha256'],'fullReturnedCipherVerified':False,
         'decryptedCatalogVerified':False}
if catalogGet.exists():
    v=read(catalogGet)
    assert v['sha256']==catalog['cipherSha256'] and v['fullIndependentGET']
    catalog['fullReturnedCipherVerified']=True
if catalogRestore.exists():
    catalog['decryptionReceipt']=read(catalogRestore)
    catalog['decryptedCatalogVerified']=True
out={'plan':'de0a79586fad2c8f56964be1c90623aea6ebf09e',
    'recordedUTC':datetime.now(timezone.utc).isoformat(),'cloud':cloud,
    'firstResumedSuccessor':read(work/'r319-rebuild.json')['fixedRemoteEvidence'],
    'sameInputContractAtR319':read(receipts/'cloud-r319-fix.json')['offline'],
    'sources':read(receipts/'source-capture-01.json'),
    'sharedSourceArchive':read(receipts/'shared-source-coverage.json'),
    'queue':{'scheduledInFrozenCampaign':len(read(work/'queue/explore.json')),
             'campaignFileContainsSearchAndHoldoutSeeds':True,'newGamesStarted':0},
    'legacyArchives':legacy,'secondaryLocalRoom':read(work/'closed-local-tail.json'),'catalog':catalog,
    'sourceArtifactsDeleted':0,'localSpaceReclaimedFromOriginals':0,
    'ossPayloadAccountingExcludingCatalog':{
        'newVerifiedObjectBytes':sum(b['bytes'] for b in batches if b['ossReadback'] and b['ossReadback']['newObject']),
        'independentDownloadedBytes':sum(b['ossReadback']['downloadedBytes'] for b in batches if b['ossReadback']),
        'decryptedMemberVerifiedBatches':sum(bool(b['ossRestored']) for b in batches)},
    'preservation':batches,'idempotency':{'r446LostAckInCopy':drill,'r318FixedHF':fixed['fixed']['replay'],
                                          'bucketDuplicateHTTP':fixed['bucketConditionalPutOnDuplicateHttp']},
    'r446ColdReplay':{'originalRulesReplayPassed':gov['originalRulesReplay'],
                            'independentFullBothSeatsReceiptFound':False,'trainingApproved':False},
    'formalTrainingRuns':0,'weightsUpdated':False}
for name,key in [('ppo-legacy-r446-01.cloud-retry.json','r446RemoteRetry'),
                 ('hf-fixed-results.json','fixedDatasetReceipts'),('background-recovery.json','backgroundRecovery')]:
    if (receipts/name).is_file():out[key]=read(receipts/name)
dest=receipts/'delivery-01.json'
with tempfile.NamedTemporaryFile(dir=receipts,mode='w',delete=False) as f:
    json.dump(out,f,ensure_ascii=False,indent=2)
    f.flush()
    os.fsync(f.fileno())
os.replace(f.name,dest)
print(dest)
