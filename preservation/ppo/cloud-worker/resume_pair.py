"""Resume one fixed original room, its archive prefix and original RNG streams."""
import argparse
import contextlib
import fcntl
import hashlib
import hmac
import json
import os
from pathlib import Path
import queue
import shutil
import signal
import sqlite3
import subprocess
import sys
import threading
import time
from archive_ack import BATCH,confirm
from checkpoint import atomic,encode,file_sha,stage
from hub_io import Hub
from one_game import final_archive
from put_object import put
from recovery_io import archive_ticket,retry,temporary_error
from session import RelayA,clean_row,rpc_key
from transport import Channel,RelayQuotaDeadline

EPOCH='resume-20261205-01'
ROOM={'A':'ppo-v31-0a8c24c7-65ae-4903-98cf-e2f8e18aaa71','B':'ppo-v31-28ec12c0-51f0-4508-942f-a5d4cdb3fbc7'}
FIRST={'A':77,'B':67}
def read(p):return json.loads(p.read_bytes())
def make_config(source,dest,since,deadline):
    cfg=read(source)
    if cfg['batch']!=BATCH or not 0<deadline-since<=43200:raise ValueError('wrong recovery scope')
    cfg.update(epoch=EPOCH,since=since-30,deadline=deadline)
    cfg['probe']={l:hmac.new(bytes.fromhex(cfg['keys']['alert'+l]),('probe/'+EPOCH).encode(),'sha256').hexdigest() for l in cfg['probe']}
    if dest.exists() and read(dest)!=cfg:raise ValueError('attempt config conflict')
    if not dest.exists():atomic(dest,encode(cfg))
    return cfg

class AArchive(RelayA):
    def upload(self,row,path):
        grant=self.call('permit',clean_row(row))
        if grant is not None:put(path,grant)
    def verify(self,row):return self.call('commit',clean_row(row))

class BArchive:
    def __init__(self,hub):self.hub=hub
    def upload(self,row,path):
        grant=self.hub.batch(clean_row(row))
        if grant is not None:put(path,grant)
    def verify(self,row):return self.hub.fixed('B',clean_row(row))

def serve_a(hub,config,attempt,deadline):
    incoming=Channel(config,'request',deadline).listen()
    outgoing=Channel(config,'reply',deadline)
    cache=attempt/'broker';cache.mkdir(exist_ok=True)
    if not incoming.opened.wait(90):raise TimeoutError('A request subscription unavailable')
    def worker():
        while time.time()<deadline:
            try:msg=incoming.messages.get(timeout=2)
            except queue.Empty:continue
            try:
                row=clean_row(msg['row']);op=msg['op'];key=rpc_key(op,row)
                if msg.get('batch')!=BATCH or row['room']!=ROOM['A'] or row['revision']<70 or msg.get('id')!=key or op not in ('permit','commit'):continue
            except (ValueError,KeyError,TypeError):continue
            saved=cache/(key+'.json')
            try:
                if op=='commit':
                    result=read(saved) if saved.exists() else hub.fixed('A',row)
                    if not saved.exists():atomic(saved,encode(result))
                else:
                    result=hub.batch(row)
                reply=dict(batch=BATCH,id=key,result=result)
            except Exception as exc:
                soft=temporary_error(exc)
                atomic(attempt/'broker-error.json',encode(dict(revision=row['revision'],op=op,utc=time.time(),type=type(exc).__name__,temporary=soft)))
                reply=dict(batch=BATCH,id=key,error='retry' if soft else 'integrity')
            try:outgoing.post(reply,budget=45)
            except RelayQuotaDeadline as exc:
                atomic(attempt/'broker-publication-blocked.json',encode(dict(retryAt=exc.retry_at,providerCode=exc.provider_code,utc=time.time())))
                return
            except (OSError,TimeoutError):pass  # A will retry the same id. A commit result is already durable.
    threading.Thread(target=worker,daemon=True).start()

def room_head(room):
    uri=(room/'room.sqlite').resolve().as_uri()+'?mode=ro'
    with contextlib.closing(sqlite3.connect(uri,uri=True)) as db:
        if db.execute('pragma quick_check').fetchall()!=[('ok',)]:raise ValueError('original SQLite integrity check failed')
        revision,=db.execute('select state_revision from sc_rooms where room_id=?',(room.name,)).fetchone()
        for raw, in db.execute('select payload_json from sc_public_journal where room_id=? order by sequence desc',(room.name,)):
            entry=json.loads(raw)
            if entry.get('type')=='accepted_transition':
                r=entry['payload']
                if (r['roomId'],r['postStateRevision'])!=(room.name,revision):raise ValueError('signed journal head differs')
                return revision,r['postStateHash'],r['journalHash']
    raise ValueError('existing signed room required')

def native_entry(game):
    # Preserve the original collector. Only its synchronous archive-hook timeout changes.
    old=game/'scripts/cloud-collect-one.mjs';source=old.read_text()
    old_arg='timeout:600000'
    if source.count(old_arg)!=1:raise ValueError('unexpected native IO hook')
    code=source.replace(old_arg,"timeout:Math.max(1000,Number(process.env.PAIR_RECOVERY_DEADLINE)*1000-Date.now()+5000)")
    out=old.with_name('cloud-resume-one.mjs')
    if out.exists() and out.read_text()!=code:raise ValueError('resume entry differs')
    if not out.exists():atomic(out,code.encode())
    return out

def run(lane,root,origin,config,base,history):
    os.umask(0o077)
    cfg=read(config);deadline=cfg['deadline']
    if cfg['batch']!=BATCH or cfg.get('epoch')!=EPOCH or time.time()>=deadline:raise ValueError('expired or foreign recovery attempt')
    base.mkdir(parents=True,exist_ok=True)
    os.environ['PAIR_NTFY_LIMIT_FILE']=str(origin/'ntfy-publish-limit.json')
    lease=(origin/'resume-pair.lock').open('a');fcntl.flock(lease,fcntl.LOCK_EX|fcntl.LOCK_NB)
    game=root/'starcraft-tmg-level3';workspace=game/'build/ppo-v31'/('cloud-pair01-'+lane);room=workspace/ROOM[lane]
    if not (room/'room.sqlite').is_file() or {p.name for p in workspace.glob('ppo-v31-*') if p.is_dir()}!={room.name}:raise ValueError('original room required')
    if (room/'result.public.json').exists():raise ValueError('room already finished; check final archive')
    spool=origin/'spool';start,state,journal=room_head(room);head=read(spool/'head.json')
    if start<FIRST[lane] or head['room']!=room.name or head['revision'] not in (start-1,start):raise ValueError('room and archive head diverged')
    policy_file=room/'behavior-checkpoint.json';policy=read(policy_file)
    pair=read(root/'jobs'/(lane+'.json'));jobs=read(root/'jobs/config.json')
    if pair['pairHash']!=jobs['pairHashes'][lane] or pair['pairHash']!=policy['freeze']['rosterPairHash'] or len(pair['rosters'])!=2 or any(r['mineralBudget']!=2000 for r in pair['rosters']):raise ValueError('original frozen pair required')
    (base/'sent').mkdir(exist_ok=True)
    for orig in (room/'failure.public.json',room/'progress.public.json',origin/'producer.json',origin/'archive-failure.json'):
        dst=base/('prior-'+orig.name)
        if orig.exists() and not dst.exists():shutil.copy2(orig,dst)
    anchor=read(history)
    if (anchor['room'],anchor['lane'],anchor['batch'],anchor['revision'],anchor['verified'])!=(room.name,lane,BATCH,69 if lane=='A' else 66,True):raise ValueError('foreign resume anchor')
    n=anchor['revision'];ticket=spool/'queue'/f'r{n:06}.json'
    prev=read(spool/'acks'/f'r{n-1:06}.json')
    if prev['sha256']!=anchor['previousFileSha256'] or prev['room']!=room.name:raise ValueError('anchor predecessor differs')
    if ticket.exists():confirm(spool,lane,read(ticket),anchor)
    stored=read(spool/'acks'/f'r{n:06}.json')
    for key in ('batch','room','lane','revision','sha256','size','previousFileSha256','stateHash','receiptHash'):
        if stored[key]!=anchor[key]:raise ValueError('anchor differs from durable ACK: '+key)
    atomic(base/'anchor.json',encode(anchor))
    alert=Channel(config,'alert'+lane,deadline)
    arming=Channel(config,'arm'+lane,deadline).listen()
    if not arming.opened.wait(90):raise TimeoutError('arm subscription unavailable')
    if lane=='B':
        hub=retry(Hub,base,n,deadline)
        serve_a(hub,config,base,deadline);route=BArchive(hub)
    else:route=AArchive(config,deadline)
    challenge=cfg['probe'][lane]
    gate_end=min(deadline,time.time()+1200)
    next_probe=0
    while time.time()<gate_end:
        if time.time()>=next_probe:
            try:alert.post(dict(batch=BATCH,lane=lane,kind='probe',challenge=challenge),budget=30)
            except TimeoutError:pass
            next_probe=time.time()+120
        try:event=arming.messages.get(timeout=3)
        except queue.Empty:continue
        if event.get('kind')=='arm' and event.get('lane')==lane and event.get('batch')==BATCH and event.get('challenge')==challenge:break
    else:raise TimeoutError('no authenticated recovery arm')
    arming.stop.set()
    seq=0;seq_lock=threading.Lock();stop=threading.Event()
    def announce(kind,code=''):
        nonlocal seq
        with seq_lock:
            seq+=1
            event=dict(batch=BATCH,lane=lane,seq=seq,utc=time.time(),kind=kind,revision=read(spool/'head.json')['revision'],code=code)
            atomic(base/'event.json',encode(event));alert.post(event,budget=45)
    def heartbeat():
        while not stop.wait(120) and time.time()<deadline:
            try:announce('heartbeat')
            except RelayQuotaDeadline as exc:
                atomic(base/'alert-unavailable.json',encode(dict(retryAt=exc.retry_at,providerCode=exc.provider_code,utc=time.time())))
                return
            except (TimeoutError,OSError):pass
    child=None
    drain_stop=threading.Event();drain_error=[]
    def drain():
        try:
            while not drain_stop.is_set() and time.time()<deadline:
                tickets=sorted((spool/'queue').glob('*.json'),key=lambda p:(p.stem=='final',p.name))
                if not tickets:drain_stop.wait(.8);continue
                row=read(tickets[0])
                if row['room']!=room.name:raise ValueError('foreign staged room')
                pred=row['revision']-(row['kind']!='terminal')
                previous=read(spool/'acks'/f'r{pred:06}.json')
                if previous['room']!=room.name or previous['sha256']!=row['previousFileSha256']:raise ValueError('local predecessor differs')
                retry(lambda:archive_ticket(route,spool,base,lane,row),base,row['revision'],deadline)
        except Exception as exc:
            drain_error.append(exc)
            atomic(base/'archive-failure.json',encode(dict(type=type(exc).__name__,utc=time.time(),revision=row['revision'] if 'row' in locals() else None)))
    def wait_ack(name):
        while time.time()<deadline:
            if drain_error:raise drain_error[0]
            if (spool/'acks'/(name+'.json')).exists():return
            time.sleep(1)
        raise TimeoutError('attempt deadline')
    remote_end=threading.Event()
    if lane=='B':
        msgs=Channel(config,'alertA',deadline).listen()
        def follow_a():
            while time.time()<deadline:
                try:event=msgs.messages.get(timeout=2)
                except queue.Empty:continue
                if event.get('batch')==BATCH and event.get('lane')=='A' and event.get('kind') in ('failed','completed'):
                    remote_end.set();return
        threading.Thread(target=follow_a,daemon=True).start()
    try:
        retry(lambda:announce('started'),base,n,deadline)
        threading.Thread(target=heartbeat,daemon=True).start()
        thread=threading.Thread(target=drain,daemon=True);thread.start()
        wait_ack(f"r{head['revision']:06}")
        os.environ.update(PAIR_RECOVERY_ATTEMPT=str(base),PAIR_RECOVERY_DEADLINE=str(deadline))
        if start>head['revision']:stage(room,spool,start,state,journal)
        wait_ack(f'r{start:06}')
        atomic(base/'caught-up.json',encode(dict(room=room.name,revision=start,stateHash=state,receiptHash=journal,policyId=policy['policyId'],commit=read(spool/'acks'/f'r{start:06}.json')['commit'])))
        entry=native_entry(game)
        args=['node',str(entry),'--mode=collect','--resume='+str(room),'--out='+str(workspace),'--games=1','--maxSteps=4096','--compressRoomSnapshots=true',
              '--seed='+str(jobs['seeds'][lane]),'--candidateVersion='+jobs['candidateVersion'],'--encoderVersion='+jobs['encoderVersion'],'--expectedSpatialVersion='+jobs['spatial'],'--rosterPair='+str(root/'jobs'/(lane+'.json'))]
        env={k:v for k,v in os.environ.items() if k.lower() not in ('hf_token','hugging_face_hub_token','huggingfacehub_api_token','openai_api_key','anthropic_api_key')}
        env.update(PAIR_CHECKPOINT_TOOL=str(Path(__file__).with_name('checkpoint.py').resolve()),PAIR_SPOOL=str(spool))
        with (base/'collector.log').open('ab') as out:
            child=subprocess.Popen(args,env=env,stdout=out,stderr=out,stdin=subprocess.DEVNULL,start_new_session=True)
            last=observed=time.time();last_rev=start
            while child.poll() is None:
                if drain_error:raise drain_error[0]
                if time.time()>=deadline:raise TimeoutError('attempt deadline')
                if time.time()-observed>=15:
                    observed=time.time();rev=read(spool/'head.json')['revision']
                    if rev!=last_rev:last_rev=rev;last=observed
                    pressure=base/'backpressure.json'
                    if pressure.exists() and observed-pressure.stat().st_mtime<25:last=observed
                    if observed-last>=5400:raise TimeoutError('native producer stopped making progress')
                time.sleep(2)
        if child.returncode:raise RuntimeError('native resume exited '+str(child.returncode))
        final_archive(workspace,spool,room);wait_ack('final')
        retry(lambda:announce('completed'),base,read(spool/'head.json')['revision'],deadline)
    except BaseException as exc:
        if child and child.poll() is None:
            os.killpg(child.pid,signal.SIGTERM)
            try:child.wait(timeout=15)
            except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
        code='RELAY_QUOTA' if isinstance(exc,RelayQuotaDeadline) else ('UPLOAD_TIMEOUT' if drain_error else ('DEADLINE' if time.time()>=deadline else 'PROCESS_EXIT'))
        atomic(base/'failure.json',encode(dict(room=room.name,code=code,type=type(exc).__name__,utc=time.time())))
        try:announce('failed',code)
        except Exception:pass
        raise
    finally:
        stop.set();drain_stop.set()
        if lane=='B':
            while time.time()<deadline and not remote_end.wait(5):pass

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('lane',choices=('A','B'));p.add_argument('runtime',type=Path);p.add_argument('original',type=Path);p.add_argument('old_config',type=Path);p.add_argument('attempt',type=Path);p.add_argument('anchor',type=Path);p.add_argument('since',type=int);p.add_argument('deadline',type=int)
    a=p.parse_args();os.umask(0o077);base=a.attempt.resolve();base.mkdir(mode=0o700,parents=True,exist_ok=True)
    config=base/'config.private.json';make_config(a.old_config.resolve(),config,a.since,a.deadline)
    run(a.lane,a.runtime.resolve(),a.original.resolve(),config,base,a.anchor.resolve())
