"""One bootstrap, one original-room producer, one bounded serial CAS archive worker."""
import argparse,contextlib,fcntl,hashlib,json,os,signal,sqlite3,subprocess,sys,time,traceback,zipfile
from pathlib import Path
from chain_common import *
HERE=Path(__file__).resolve().parent
CFG=read(HERE/'config.safe.json');ROOT=HERE/'runtime';GAME=ROOT/'starcraft-tmg-level3';ROOMPATH=Path(CFG['originalRoom'])
SPOOL=B/'production-A/spool';Q=SPOOL/'queue';OUT=GAME/'build/ppo-v31/cloud-segment-A'
sys.path.insert(0,str(HERE/'workers'))
from archive_ack import confirm
from one_game import final_archive
from alarm_io import TaskAlarm

def active():
    found=[]
    for p in Path('/proc').iterdir():
        if not p.name.isdigit():continue
        try:a=[os.fsdecode(x) for x in (p/'cmdline').read_bytes().split(b'\0') if x];s=(p/'stat').read_text().split(') ',1)[1].split()[0]
        except (OSError,IndexError):continue
        if s not in ('Z','X') and any(Path(x).name in ('cloud-segment-resume.mjs','cloud-resume-one.mjs','cloud-collect-one.mjs','session.py','resume_pair.py','one_game.py') for x in a) and any(str(B) in x for x in a):found.append(int(p.name))
    return found
def signed(revision=None):
    with contextlib.closing(sqlite3.connect((ROOMPATH/'room.sqlite').as_uri()+'?mode=ro',uri=True,timeout=5)) as db:
        db.execute('PRAGMA query_only=ON');db.execute('BEGIN');current,=db.execute('SELECT state_revision FROM sc_rooms WHERE room_id=?',(ROOM,)).fetchone()
        target=current if revision is None else revision
        for raw, in db.execute('SELECT payload_json FROM sc_public_journal WHERE room_id=? ORDER BY sequence DESC',(ROOM,)):
            event=json.loads(raw)
            if event.get('type')=='accepted_transition' and event['payload']['postStateRevision']==target:return current,event['payload']
    raise Stop('NATIVE_SIGNED_RECEIPT_MISSING')
def no_credentials():
    code='import os,json;print(json.dumps({k:bool(os.environ.get(k)) for k in ("HF_token","HF_TOKEN","HUGGING_FACE_HUB_TOKEN","AWS_ACCESS_KEY_ID","AWS_SECRET_ACCESS_KEY")}))'
    p=subprocess.run([sys.executable,'-c',code],capture_output=True,text=True,timeout=5);need(p.returncode==0 and not any(json.loads(p.stdout).values()),'LONG_TERM_CREDENTIAL_VISIBLE')
def verify_payload():
    m=read(HERE/'payload/manifest.json');need(m['room']==ROOM and m['previousFixedCommit']==CFG['previousFixedCommit'] and m['startRevision']==271,'SEGMENT_MANIFEST_SCOPE')
    for name,h in m['artifacts'].items():
        need(Path(name).parent.as_posix()=='segment' and sha(HERE/'payload'/Path(name).name)==h,'SEGMENT_ARTIFACT_HASH')
    return m
def install(m):
    no_credentials();need(not active(),'ORIGINAL_COLLECTOR_ACTIVE');current,r=signed();head=read(SPOOL/'head.json');ack=read(SPOOL/'acks/r000270.json')
    need(current==head['revision']==270 and ack['commit']==CFG['previousFixedCommit'] and ack['sha256']==CFG['previousFileSha256'] and ack['verified'] is True,'ORIGINAL_R270_ANCHOR')
    need(r['postStateHash']==ack['stateHash'] and r['journalHash']==ack['receiptHash'],'ORIGINAL_NATIVE_FIXED_ANCHOR')
    need(sha(ROOMPATH/'samples.ndjson')==CFG['historySamplePrefixSha256'] and (ROOMPATH/'samples.ndjson').stat().st_size==CFG['historySamplePrefixBytes'],'ORIGINAL_HISTORY_PREFIX')
    need(not (ROOMPATH/'result.public.json').exists(),'ROOM_ALREADY_TERMINAL')
    old=(ROOMPATH/'behavior-checkpoint.json').read_bytes();need(hashlib.sha256(old).hexdigest()==m['artifacts']['segment/behavior-v5.json'],'ORIGINAL_V5_POLICY')
    target=ROOMPATH/'segment-v6';need(not target.exists(),'SEGMENT_ALREADY_INSTALLED_INSPECT_BEFORE_RESTART');target.mkdir(mode=0o700)
    for f in (HERE/'payload').iterdir():
        if f.is_file():
            with (target/f.name).open('xb') as out:out.write(f.read_bytes());out.flush();os.fsync(out.fileno())
    temp=ROOMPATH/'behavior-checkpoint.segment-partial'
    with temp.open('xb') as out:out.write((target/'behavior-v6.json').read_bytes());out.flush();os.fsync(out.fileno())
    os.replace(temp,ROOMPATH/'behavior-checkpoint.json')
    atomic(HERE/'production/installed.json',{'room':ROOM,'segmentId':m['segmentId'],'utc':time.time(),'previousRevision':270})

class AuditEvents(list):
    def __init__(self,path):super().__init__();self.path=path
    def append(self,value):
        super().append(value)
        with self.path.open('a') as f:f.write(json.dumps(value,separators=(',',':'))+'\n');f.flush();os.fsync(f.fileno())

class Supervisor:
    def __init__(self,boot,m,deadline):
        self.run=HERE/'production';self.run.mkdir(mode=0o700,exist_ok=True);self.m=m;self.scope=Scope();self.slot=self.scope.slot(boot,271)
        self.deadline=deadline;self.cutoff=deadline-600;self.terminal_allowed=boot.get('terminalTickets') is True
        self.http=Http(deadline);self.http.events=AuditEvents(self.run/'http-events.ndjson');self.child=None;self.steps=[];self.state='prepared';self.t0=None;self.nativeStartedUtc=None
        self.alarm=TaskAlarm(read(HERE/'alarm-config.private.json'),self.run/'alarm',deadline,self.scope)
        test=read(HERE/'alarm-preflight/last.safe.json');need(test['delivered'] is True and test['code']=='A_ALARM_TEST','ALARM_TEST_NOT_DELIVERED')
        need(read(HERE/'alarm-preflight/capability.safe.json')['objectIdentitySha256']==read(self.run/'alarm/capability.safe.json')['objectIdentitySha256'],'ALARM_TEST_OBJECT_MISMATCH')
        (self.run/'continue').mkdir(exist_ok=True);(self.run/'requests').mkdir(exist_ok=True);(self.run/'grants').mkdir(exist_ok=True)
    def publish(self):atomic(self.run/'state.safe.json',{'room':ROOM,'state':self.state,'steps':self.steps,'supervisorPid':os.getpid(),'nativePid':self.child.pid if self.child else None,'nativeExitCode':self.child.poll() if self.child else None,'deadlineUtc':self.deadline,'generationCutoffUtc':self.cutoff,'serialArchive':True,'peakInFlightArchive':1,'unconfirmedQueueCount':len(list(Q.glob('*.zip'))),'new271Fixed':any(x['revision']==271 and x['kind']=='checkpoint' for x in self.steps)})
    def start(self):
        jobs=read(ROOT/'jobs/config.json');env={k:v for k,v in os.environ.items() if k.lower() not in ('hf_token','hugging_face_hub_token','aws_access_key_id','aws_secret_access_key','openai_api_key','anthropic_api_key')}
        env.update(PAIR_CHECKPOINT_TOOL=str(HERE/'workers/segment_gate.py'),PAIR_SPOOL=str(SPOOL),PAIR_RECOVERY_ATTEMPT=str(self.run),PAIR_RECOVERY_DEADLINE=str(self.deadline),SEGMENT_GENERATION_CUTOFF=str(self.cutoff))
        args=['node',str(GAME/'scripts/cloud-segment-resume.mjs'),'--mode=collect','--resume='+str(ROOMPATH),'--out='+str(OUT),'--games=1','--maxSteps=4096','--compressRoomSnapshots=true','--seed='+str(jobs['seeds']['A']),'--candidateVersion='+self.m['candidateVersion'],'--encoderVersion='+self.m['encoderVersion'],'--expectedSpatialVersion='+jobs['spatial'],'--rosterPair='+str(ROOT/'jobs/A.json')]
        self.nativeStartedUtc=time.time()
        with (self.run/'native.private.log').open('ab') as log:self.child=subprocess.Popen(args,env=env,stdin=subprocess.DEVNULL,stdout=log,stderr=log,start_new_session=True)
        self.state='native_resuming';self.publish()
    def boundary(self):
        try:
            v=read(self.run/'native-boundary.json');p=Path('/proc')/str(v['pid']);s=(p/'stat').read_text().split(') ',1)[1].split();args=[os.fsdecode(x) for x in (p/'cmdline').read_bytes().split(b'\0') if x]
            if not self.child or v['ppid']!=self.child.pid or int(s[1])!=self.child.pid or s[0] in ('Z','X') or str(HERE/'workers/segment_gate.py') not in args:return None
            n,r=signed();h=read(SPOOL/'head.json')
            if n!=h['revision'] or n!=v['revision'] or r['postStateHash']!=v['stateHash'] or r['journalHash']!=v['receiptHash']:return None
            return v
        except (FileNotFoundError,ProcessLookupError,KeyError,IndexError):return None
    def stop(self,archived=True):
        if not self.child or self.child.poll() is not None:return
        atomic(self.run/'stop-generation.json',{'utc':time.time()});until=min(self.deadline+30,time.time()+180)
        while time.time()<until:
            v=self.boundary();ready=read(self.run/'pause-ready.json') if (self.run/'pause-ready.json').exists() else None
            if v and ((not archived) or (ready and ready['pid']==v['pid'] and (SPOOL/'acks'/f"r{v['revision']:06}.json").exists())):
                need(os.getpgid(self.child.pid)==self.child.pid,'NATIVE_PROCESS_GROUP');os.killpg(self.child.pid,signal.SIGTERM);self.child.wait(timeout=15)
                atomic(self.run/'safe-pause.json',{'room':ROOM,'revision':v['revision'],'archived':archived,'nativeStopped':True,'utc':time.time()});return
            if self.child.poll() is not None:return
            time.sleep(.25)
        raise Stop('SAFE_BOUNDARY_TIMEOUT')
    def row(self,n,terminal=False):
        name='final' if terminal else f'r{n:06}';row=read(Q/(name+'.json'));p=Q/(name+'.zip')
        need(row['room']==ROOM and row['revision']==n and row['file']==p.name and row['kind']==('terminal' if terminal else 'checkpoint'),'ORIGINAL_TICKET_SCOPE')
        need(not p.is_symlink() and p.stat().st_size==row['size'] and sha(p)==row['sha256'],'FRESH_PACKAGE_HASH_SIZE')
        prev=read(SPOOL/'acks'/f"r{n if terminal else n-1:06}.json");need(prev['verified'] is True and row['previousFileSha256']==prev['sha256'],'PREVIOUS_FIXED_LOCAL_CHAIN')
        _,r=signed(n);need(row['stateHash']==r['postStateHash'] and row['receiptHash']==r['journalHash'],'NATIVE_RECEIPT_PACKAGE_MATCH')
        if not terminal:
            with zipfile.ZipFile(p) as z:
                meta=json.loads(z.read('checkpoint.json'));s=json.loads(z.read('sample.ndjson'))
                need(all(meta[k]==row[k] for k in ('room','revision','stateHash','receiptHash','previousFileSha256')),'CHECKPOINT_METADATA')
                need(s['stateRevision']==n-1 and s['observation']['encoderVersion']==s['encoderVersion']==self.m['encoderVersion'] and s['policyId']==self.m['newPolicyId'],'NEW_SEGMENT_SAMPLE_CONTRACT')
                need(s['behaviorSegmentId']==self.m['segmentId'],'NEW_SEGMENT_ID')
                if n==271:
                    need(z.read('segment/manifest.json')==(HERE/'payload/manifest.json').read_bytes(),'FIRST_SEGMENT_MANIFEST_EXACT')
                    for name,h in self.m['artifacts'].items():need(hashlib.sha256(z.read(name)).hexdigest()==h,'FIRST_SEGMENT_SOURCE_ARTIFACT_HASH')
        return row,p
    def archive(self,n,terminal=False):
        row,p=self.row(n,terminal);need(self.slot is not None and self.slot['revision']==(n+1 if terminal else n),'CONTROL_SLOT_REVISION')
        start=time.monotonic();utc=time.time();self.t0=self.t0 if self.t0 is not None else start;begin=len(self.http.events)
        body=control_body(row);request=self.run/'requests'/('final.json' if terminal else f'r{n:06}.json');request.write_bytes(body)
        self.state='requesting';self.publish();req=self.scope.action(self.slot['req'],'PUT',2048,hashlib.sha256(body).hexdigest(),True)
        sent=self.http.put(req,request,2048,hashlib.sha256(body).hexdigest(),'request',n);request_end=time.monotonic()
        self.state='waiting_grant';self.publish();encrypted=self.http.get(self.slot['grant'],'grant',n);offer=cms(encrypted)
        need(offer['revision']==n and offer['sha256']==row['sha256'],'GRANT_OBJECT_IDENTITY')
        self.terminal_allowed=offer.get('terminalTickets') is True
        if 'alarmPut' in offer:
            need('alarmRun' in offer,'ALARM_GRANT_RUN_MISSING');self.alarm.refresh(offer['alarmPut'],offer['alarmRun'])
        put=self.scope.action(offer['put'],'PUT',row['size'],row['sha256'],True);get=self.scope.action(offer['get'],'GET')
        next_slot=self.scope.slot(offer['next'],n+1) if offer.get('next') is not None and not terminal else None
        (self.run/'grants'/('final.cms' if terminal else f'r{n:06}.cms')).write_bytes(encrypted);grant_end=time.monotonic()
        if next_slot and time.time()<self.cutoff and not (self.run/'stop-generation.json').exists():atomic(self.run/'continue'/f'r{n+1:06}.json',{'room':ROOM,'revision':n+1})
        self.state='uploading';self.publish();up=self.http.put(put,p,row['size'],row['sha256'],'upload',n);up_end=time.monotonic()
        self.state='fixed_receipt';self.publish();receipt=fixed(json.loads(self.http.get(get,'fixed_receipt',n,131072)),row);fixed_end=time.monotonic()
        marker=confirm(SPOOL,'A',row,receipt);cold=subprocess.run([sys.executable,'-c','import json,sys;print(json.dumps(json.load(open(sys.argv[1]))))',str(marker)],capture_output=True,text=True,timeout=5)
        need(cold.returncode==0 and json.loads(cold.stdout)==receipt and not p.exists() and not p.with_suffix('.json').exists(),'FIXED_COLD_ACK_GC')
        done=time.monotonic();x={'revision':n,'kind':row['kind'],'bytes':row['size'],'sha256':row['sha256'],'commit':receipt['commit'],'startUtc':utc,'endUtc':time.time(),'requestSeconds':request_end-start,'grantSeconds':grant_end-request_end,'uploadSeconds':up_end-grant_end,'fixedReceiptSeconds':fixed_end-up_end,'gcSeconds':done-fixed_end,'seconds':done-start,'sinceFirstRequestSeconds':done-self.t0,'requestStatus':sent['httpStatus'],'uploadStatus':up['httpStatus'],'coldAckVerified':True,'zipTicketRemoved':True,'events':self.http.events[begin:]}
        self.steps.append(x);self.slot=next_slot;self.state='archived';self.publish()
        if n==271 and not terminal:
            atomic(self.run/'first-new-fixed.safe.json',x);print(json.dumps({'kind':'SEGMENT_A_FIRST_FIXED','room':ROOM,**x},separators=(',',':')),flush=True)
    def natural(self):
        result=read(ROOMPATH/'result.public.json');need(result['terminated'] is True and not result['truncated'] and result['originalRulesReplay'] is True,'NATIVE_NATURAL_TERMINAL')
        row=final_archive(OUT,SPOOL,ROOMPATH)
        if self.terminal_allowed and self.slot:self.archive(row['revision'],True);self.state='natural_terminal_archived'
        else:
            self.state='natural_terminal_final_preserved_pending_capability'
            try:self.alarm.send('failed','A_FINAL_ARCHIVE_CAPABILITY_MISSING',row['revision'],ROOM)
            except Exception:pass
    def run_all(self):
        try:
            self.start();n=271
            while time.time()<self.deadline:
                while not (Q/f'r{n:06}.json').exists():
                    if self.child.poll() is not None:
                        if self.child.returncode==0 and (ROOMPATH/'result.public.json').exists():self.natural();return
                        raise Stop('NATIVE_EXITED_BEFORE_NEXT_CHECKPOINT')
                    if time.time()>=self.cutoff:
                        atomic(self.run/'stop-generation.json',{'utc':time.time()});v=self.boundary();ready=read(self.run/'pause-ready.json') if (self.run/'pause-ready.json').exists() else None
                        if v and ready and ready['pid']==v['pid']:
                            self.stop(True);self.state='deadline_safely_paused';return
                    need(time.time()<self.deadline,'ARCHIVE_DEADLINE');time.sleep(.25)
                self.archive(n)
                if not self.slot:
                    boundary=self.boundary()
                    if boundary and boundary.get('terminal'):
                        atomic(self.run/'continue'/f'r{n+1:06}.json',{'room':ROOM,'revision':n+1,'finalizationOnly':True})
                        self.child.wait(timeout=max(1,min(600,self.deadline-time.time())))
                        need(self.child.returncode==0,'NATIVE_TERMINAL_FINALIZATION_FAILED');self.natural();return
                    self.stop(True);self.state='scope_complete_safely_paused';return
                n+=1
            raise Stop('ARCHIVE_DEADLINE')
        except BaseException as e:
            failure={'code':str(e) if isinstance(e,Stop) else 'INTERNAL_ERROR','type':type(e).__name__,'utc':time.time(),'frames':[{'file':Path(f.filename).name,'line':f.lineno,'function':f.name} for f in traceback.extract_tb(e.__traceback__)]}
            atomic(self.run/'stop-generation.json',{'utc':time.time()})
            alarmCode='A_DEADLINE' if isinstance(e,Stop) and 'DEADLINE' in str(e) else 'A_NATIVE_EXITED' if self.child and self.child.poll() not in (None,0) else 'A_ARCHIVE_FAILED'
            f=ROOMPATH/'failure.public.json'
            if f.exists() and self.nativeStartedUtc and f.stat().st_mtime>=self.nativeStartedUtc:
                message=read(f).get('message','')
                if any(x in message for x in ('PPO_ACTION_PARAMETER_VISIBILITY_UNREVIEWED','unbound player-visible action reference','V6_','V5_')):alarmCode='A_INPUT_CONTRACT_REJECTED'
                match=re.search(r'(PPO_ACTION_PARAMETER_VISIBILITY_UNREVIEWED:[A-Za-z0-9_]+|unbound player-visible action reference: [A-Za-z0-9_]+|V6_[A-Z_]+|V5_[A-Z_]+)',message)
                if match:failure['nativeInputContractCode']=match.group(1)
            atomic(self.run/'archive-failure.json',failure)
            try:
                revision=signed()[0];status=self.alarm.send('failed',alarmCode,revision,ROOM);failure['alarm']={k:status[k] for k in ('delivered','httpStatus','attempts') if k in status}
            except Exception as alarmError:failure['alarm']={'delivered':False,'errorType':type(alarmError).__name__}
            atomic(self.run/'archive-failure.json',failure)
            if self.child:
                try:self.stop(False)
                except Exception as stop:failure['pauseError']=type(stop).__name__;atomic(self.run/'archive-failure.json',failure)
            self.state='failed'
        finally:self.publish();atomic(self.run/'final.safe.json',{'state':self.state,'nativeExitCode':self.child.poll() if self.child else None,'steps':self.steps,'originalRoom':ROOM,'utc':time.time()})

def main():
    os.umask(0o077);p=argparse.ArgumentParser();p.add_argument('--source-grant',type=Path);args=p.parse_args()
    if not args.source_grant:print(json.dumps({'state':'waiting_source_slot','originalRoomUnchanged':True,'startRevision':271,'encoderVersion':CFG['encoderVersion']}));return
    no_credentials();ready=read(HERE/'ready.safe.json');need(ready['offlinePassed'] is True,'OFFLINE_NOT_PASSED');m=verify_payload()
    source=cms(args.source_grant.read_bytes());boot=source['next'] if source.get('revision')==270 else source;scope=Scope();scope.slot(boot,271);_,issued,_=signed_info(boot['req'])
    if 'runId' in boot:need(boot['runId']==CFG['runId'],'ARCHIVE_RUN_ID')
    else:need(CFG['runId'] in urllib.parse.unquote(urllib.parse.urlsplit(boot['req']['url']).path),'CONTROL_SLOT_RUN_NAMESPACE')
    deadline=min(CFG['archiveDeadlineUtc'],issued+CFG['maxArchiveSeconds']-120,time.time()+CFG['maxArchiveSeconds']-120,float(boot.get('taskDeadlineUtc',1e20)))
    need(deadline-time.time()>600,'INSUFFICIENT_ARCHIVE_LISTENER_WINDOW')
    production=HERE/'production';production.mkdir(mode=0o700,exist_ok=True)
    with (production/'once.lock').open('x') as f:f.write(str(os.getpid()))
    lease=(B/'production-A/resume-pair.lock').open('a');fcntl.flock(lease,fcntl.LOCK_EX|fcntl.LOCK_NB)
    supervisor=Supervisor(boot,m,deadline);install(m);supervisor.run_all();need(supervisor.state!='failed','SEGMENT_FAILED')
if __name__=='__main__':
    try:main()
    except Exception as e:
        if not (HERE/'production/archive-failure.json').exists():
            try:
                alarm=TaskAlarm(read(HERE/'alarm-config.private.json'),HERE/'startup-alarm',CFG['archiveDeadlineUtc']);alarm.send('failed','A_STARTUP_FAILED',read(SPOOL/'head.json')['revision'],ROOM)
            except Exception:pass
        print(json.dumps({'state':'launch_failed','code':str(e) if isinstance(e,Stop) else 'INTERNAL_ERROR','type':type(e).__name__,'frames':[{'file':Path(f.filename).name,'line':f.lineno} for f in traceback.extract_tb(e.__traceback__)]}),flush=True);raise SystemExit(1)
