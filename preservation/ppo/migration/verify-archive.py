"""Copy one named legacy ZIP read-only, then restore and check it on healthy storage."""
import hashlib
import fcntl
import json
import math
import os
from pathlib import Path
import runpy
import sqlite3
import sys
import time
import zipfile

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parents[2]
LOCAL = PROJECT/'build/starcraft-ppo-readback-qV3EygBg/deployment-zone-mijfha6v/corrected'
EXT = Path('/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3')
VAULT = HERE/'legacy'
read = lambda path: json.loads(path.read_bytes())
put = runpy.run_path(str(HERE/'preserve-sources.py'))['put']


def verify(rev, checked_copy=False):
    os.umask(0o077)
    if checked_copy:
        assert rev==316
        lock=(HERE.parent/'locks/healthy-read-window.lock').open('a')
        fcntl.flock(lock,fcntl.LOCK_EX)
    review=LOCAL/'first-finished-training-review-59p4y1r3'
    repair=LOCAL/'sentry-r315-2wz0uunh'
    if rev == 446:
        witness=read(review/'first-terminal-external-readback.public.json')
        slot=Path(witness['archiveReceipt'])
        ack=read(slot)
        archive_root=slot.parents[4]
    elif rev == 316:
        witness=read(repair/'live-r316-external-recovery.public.json')
        ack=read(repair/'live-r316-local-ack.public.json')
        slot=Path(read(repair/'live-r316.public.json')['external'])
        archive_root=slot.parents[4]
    else:
        raise ValueError('unsupported legacy revision')
    archive=archive_root/ack['file']
    assert str(archive)+'.verified.json' == str(slot)
    assert ack['revision']==rev and witness['archiveSha256']==ack['sha256']
    local=VAULT/'archives'/ack['file']
    if checked_copy:
        start=time.monotonic()
        digest=hashlib.sha256()
        with local.open('rb') as stream:
            while chunk:=stream.read(262144):
                digest.update(chunk)
                time.sleep(max(0,start+stream.tell()/8388608-time.monotonic()))
        assert local.stat().st_size==ack['bytes'] and digest.hexdigest()==ack['sha256']
    else:
        raw=archive.read_bytes() if not local.is_file() else local.read_bytes()
        assert len(raw)==ack['bytes'] and hashlib.sha256(raw).hexdigest()==ack['sha256']
        put(local,raw)
        del raw
    slot_digest=None
    slot_to_read=VAULT/'indexes'/str(rev)/'original-sidecar.bin' if checked_copy else slot
    if slot_to_read.exists() or rev!=316:
        original_slot=slot_to_read.read_bytes()
        slot_digest=hashlib.sha256(original_slot).hexdigest()
        put(VAULT/'indexes'/str(rev)/'original-sidecar.bin',original_slot)
    repair_sha=None
    if rev==316:
        prior=repair/'live-r316-archive-reread.public.json'
        put(VAULT/'indexes'/'316'/'original-index-inspection.json',prior.read_bytes())
        recovered_path=VAULT/'indexes'/'316'/'recovered.json' if checked_copy else Path(witness['externalRecoveryReceipt'])
        recovered=recovered_path.read_bytes()
        repair_sha=hashlib.sha256(recovered).hexdigest()
        assert repair_sha==witness['externalRecoveryReceiptSha256'] and json.loads(recovered)==ack
        put(VAULT/'indexes'/'316'/'recovered.json',recovered)
    else:
        assert json.loads(original_slot)==ack
    out=VAULT/('restoration-'+str(rev))
    out.mkdir(parents=True,exist_ok=True)
    done=list(out.glob('restored-room-*/verification.public.json'))
    if len(done)>1:raise ValueError('ambiguous prior restoration')
    if done:proof=read(done[0])
    else:
        if checked_copy:raise ValueError('missing original restoration evidence')
        sys.path.insert(0,str(EXT/'scripts'))
        restore=runpy.run_path(str(EXT/'scripts/restore-starcraft-ppo-room-archive.py'))['restore_record']
        proof=restore(ack,VAULT/'archives',out)
    restored=Path(proof['restoredRoom'])
    assert proof['archiveSha256']==ack['sha256'] and proof['room']==ack['room']
    assert restored.resolve().is_relative_to(out.resolve()) and restored.name==ack['room']
    with zipfile.ZipFile(local) as zipped:
        sample_member_hash=json.loads(zipped.read('backup.public.json'))['membersSha256']['samples.ndjson']
    counts={'multiChoice':0,'forced':0,'probabilityRowsVerified':0}
    encoders=set(); policies=set();rng={}
    h=hashlib.sha256()
    start=time.monotonic()
    with (restored/'samples.ndjson').open('rb') as f:
        for i,line in enumerate(f):
            if checked_copy:time.sleep(max(0,start+f.tell()/8388608-time.monotonic()))
            h.update(line)
            if rev==316 and i+1==315:
                assert h.hexdigest()==read(repair/'verification.public.json')['originalSamplesSha256']
            s=json.loads(line); menu=s['candidateOrder']; probs=s['probabilities']; obs=s['observation']
            assert s['stateRevision']==i and len(menu)==len(probs)==len(obs['candidates'])==len(s['candidateProposals'])
            assert [c['key'] for c in obs['candidates']]==menu
            assert all(math.isfinite(v) and v>=0 for v in probs) and abs(sum(probs)-1)<1e-6
            idx=s['actionIndex']
            assert 0<=idx<len(menu) and probs[idx]>0 and s['candidateProposals'][idx]==s['proposal']
            assert abs(math.log(probs[idx])-s['oldLogProb'])<1e-6
            counts['multiChoice' if len(menu)>1 else 'forced']+=1;counts['probabilityRowsVerified']+=1
            encoders.add(obs['encoderVersion']);policies.add(s['policyId']);rng[s['toPlay']]=s['rngAfter']
    assert h.hexdigest()==sample_member_hash
    if rev==446:assert h.hexdigest()==witness['samplePrefixSha256']
    assert proof['sampleReceiptLinks']==rev and proof['sqliteIntegrity']=='ok' and proof['stateHash']==ack['stateHash'] and proof['receiptHash']==ack['receiptHash']
    facts={}
    if rev==446:
        db=sqlite3.connect((restored/'room.sqlite').as_uri()+'?mode=ro&immutable=1',uri=True)
        events=[e for seq,data in db.execute('select sequence,payload_json from sc_public_journal where room_id=? and sequence in (446,447) order by sequence',(ack['room'],)) for e in json.loads(data)['payload']['events']]
        db.close()
        assert witness['recordedScore'] in events and witness['recordedTerminal'] in events
        state=read(restored/'authority.json')['state']
        budgets={seat:v['armyResourceBudgetResult']['mineralSpent'] for seat,v in state['armyCompositionUpgradeAuditsBySide'].items()}
        assert budgets=={'player1':2000,'player2':2000}
        facts=dict(budgets=budgets,scores=witness['recordedScore']['resultingScores'],winner=witness['recordedTerminal']['winnerSideKey'])
    receipt=dict(**proof,**counts,**facts,sourceSidecarSha256=slot_digest,repairedSidecarSha256=repair_sha,
                 samplePrefixSha256=h.hexdigest(),encoderVersions=sorted(encoders),policyIds=sorted(policies),
                 rngAfterBySeat=rng,localArchive=str(local),sourceArchive=str(archive),
                 originalSidecarPresentAtRecordedPath=slot_digest is not None)
    name=HERE/('legacy-r'+str(rev)+'.json')
    with name.open('x') as f:json.dump(receipt,f,indent=2)
    print('verified',rev,'receipt and sample links',proof['sampleReceiptLinks'],'sha256',ack['sha256'],flush=True)


if __name__=='__main__':
    verify(int(sys.argv[1]),'--checked-copy' in sys.argv[2:])
