"""Generate one genuine R271 only in the existing isolated R270 snapshot."""
import hashlib,json,os,signal,sqlite3,subprocess,sys,time,zipfile
from contextlib import closing
from pathlib import Path
HERE=Path(__file__).resolve().parent;cfg=json.loads((HERE/'config.safe.json').read_bytes());room=Path(cfg['isolatedRoom']);game=HERE/'runtime/starcraft-tmg-level3';base=HERE.parent
os.umask(0o077);attempt=HERE/'offline-step';attempt.mkdir(mode=0o700,exist_ok=False);spool=attempt/'spool';(spool/'acks').mkdir(parents=True);(spool/'queue').mkdir()
for name in ('head.json','acks/r000270.json'):(spool/name).write_bytes((base/'production-A/spool'/name).read_bytes())
for f in (HERE/'payload').iterdir():
    dest=room/'segment-v6'/f.name;dest.parent.mkdir(exist_ok=True);dest.write_bytes(f.read_bytes())
(room/'behavior-checkpoint.json').write_bytes((HERE/'payload/behavior-v6.json').read_bytes())
with closing(sqlite3.connect((room/'room.sqlite').as_uri()+'?mode=ro',uri=True)) as live,closing(sqlite3.connect(attempt/'r270-baseline.sqlite')) as out:live.backup(out);out.execute('PRAGMA journal_mode=DELETE')
jobs=json.loads((HERE/'runtime/jobs/config.json').read_bytes());deadline=time.time()+600
env={k:v for k,v in os.environ.items() if k.lower() not in ('hf_token','hugging_face_hub_token','aws_access_key_id','aws_secret_access_key','openai_api_key','anthropic_api_key')}
env.update(PAIR_CHECKPOINT_TOOL=str(HERE/'workers/offline_step_gate.py'),PAIR_SPOOL=str(spool),PAIR_RECOVERY_ATTEMPT=str(attempt),PAIR_RECOVERY_DEADLINE=str(deadline))
args=['node',str(game/'scripts/cloud-segment-resume.mjs'),'--mode=collect','--resume='+str(room),'--out='+str(game/'build/ppo-v31/v5-isolated-output'),'--games=1','--maxSteps=4096','--compressRoomSnapshots=true','--seed='+str(jobs['seeds']['A']),'--candidateVersion='+jobs['candidateVersion'],'--encoderVersion='+cfg['encoderVersion'],'--expectedSpatialVersion='+jobs['spatial'],'--rosterPair='+str(HERE/'runtime/jobs/A.json')]
with (attempt/'native.private.log').open('ab') as log:proc=subprocess.Popen(args,env=env,stdin=subprocess.DEVNULL,stdout=log,stderr=log,start_new_session=True)
try:
    until=time.monotonic()+360
    while not (attempt/'offline-step.ready.json').exists():
        if proc.poll() is not None:raise RuntimeError('ISOLATED_NATIVE_EXITED_'+str(proc.returncode))
        if time.monotonic()>until:raise TimeoutError('ISOLATED_NATIVE_TIMEOUT')
        time.sleep(.25)
    ready=json.loads((attempt/'offline-step.ready.json').read_bytes());assert ready['revision']==271 and ready['ppid']==proc.pid
    hook=Path('/proc')/str(ready['pid']);stat=(hook/'stat').read_text().split(') ',1)[1].split();assert int(stat[1])==proc.pid and str(HERE/'workers/offline_step_gate.py').encode() in (hook/'cmdline').read_bytes().split(b'\0')
    with closing(sqlite3.connect((room/'room.sqlite').as_uri()+'?mode=ro',uri=True)) as db:
        assert db.execute('PRAGMA quick_check').fetchall()==[('ok',)]
        assert db.execute('SELECT state_revision FROM sc_rooms WHERE room_id=?',(cfg['room'],)).fetchone()==(271,)
    row=json.loads((spool/'queue/r000271.json').read_bytes());data=(spool/'queue/r000271.zip').read_bytes();assert len(data)==row['size'] and hashlib.sha256(data).hexdigest()==row['sha256']
    with zipfile.ZipFile(spool/'queue/r000271.zip') as z:
        m=json.loads(z.read('segment/manifest.json'));sample=json.loads(z.read('sample.ndjson'));assert sample['stateRevision']==270 and sample['observation']['encoderVersion']==sample['encoderVersion']==cfg['encoderVersion'];assert sample['policyId']==m['newPolicyId']
        assert row['previousFileSha256']==json.loads((spool/'acks/r000270.json').read_bytes())['sha256']
        for name,h in m['artifacts'].items():assert hashlib.sha256(z.read(name)).hexdigest()==h
    raw=(room/'samples.ndjson').read_bytes();assert len(raw.splitlines())==271 and hashlib.sha256(raw[:cfg['historySamplePrefixBytes']]).hexdigest()==cfg['historySamplePrefixSha256']
    assert os.getpgid(proc.pid)==proc.pid;os.killpg(proc.pid,signal.SIGTERM);exitcode=proc.wait(timeout=15)
    report={'status':'passed','fixtureOnly':True,'notOriginalAData':True,'roomIdentityReusedInIsolatedSnapshot':cfg['room'],'newSignedRevision':271,'signedSamples':271,'historicalSamplesBytePreserved':270,'historyPrefixSha256':cfg['historySamplePrefixSha256'],'newSamplePreRevision':sample['stateRevision'],'encoderVersion':sample['observation']['encoderVersion'],'policyId':sample['policyId'],'segmentId':m['segmentId'],'candidateCount':len(sample['candidateOrder']),'observationHash':sample['observationHash'],'checkpointBytes':row['size'],'checkpointSha256':row['sha256'],'stateHash':row['stateHash'],'receiptHash':row['receiptHash'],'previousFileSha256':row['previousFileSha256'],'manifestArtifactsVerified':True,'nativeStoppedAtSignedSampleBoundary':True,'nativeStopExitCode':exitcode,'hfUploaded':False,'originalRoomNotOpened':True}
except BaseException as e:
    report={'status':'failed','fixtureOnly':True,'errorType':type(e).__name__,'code':str(e) if isinstance(e,(RuntimeError,TimeoutError)) else 'ASSERTION','nativeExitCode':proc.poll()}
    # Preserve the exact sample/db and private failure log. Never retry a native step.
    if proc.poll() is None:report['nativeStillRunning']=True
    (attempt/'result.safe.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report));raise
(attempt/'result.safe.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,separators=(',',':')))
