"""Run the data plane and send one synthetic failure probe before a real game is enabled."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import queue
import re
import secrets
import subprocess
import sys
import threading
import time
from archive_ack import BATCH,confirm
from checkpoint import atomic,encode
from hub_io import Hub
from put_object import put
from transport import Channel

def clean_row(r):
    keys=('revision','kind','room','sha256','size','stateHash','receiptHash','previousFileSha256')
    out={k:r[k] for k in keys}
    if type(out['revision'])!=int or not 0<=out['revision']<=4096 or out['kind'] not in ('checkpoint','terminal'):raise ValueError('invalid revision')
    if not re.fullmatch(r'ppo-v31-[a-f0-9-]{36}',out['room']) or not re.fullmatch(r'[a-f0-9]{64}',out['sha256']) or type(out['size'])!=int or not 0<out['size']<=512*1024**2:raise ValueError('invalid upload request')
    return out

def rpc_key(op,row):
    return hashlib.sha256(encode([BATCH,'A',op,row])).hexdigest()

class RelayA:
    def __init__(self,keys,deadline):
        self.tx=Channel(keys,'request',deadline)
        self.rx=Channel(keys,'reply',deadline).listen()
        if not self.rx.opened.wait(90):raise TimeoutError('reply listener unavailable')

    def call(self,op,row):
        key=rpc_key(op,row)
        for attempt in range(3):
            self.tx.post(dict(batch=BATCH,op=op,row=row,id=key))
            until=min(time.time()+75,self.tx.deadline)
            while time.time()<until:
                try:reply=self.rx.messages.get(timeout=max(0,min(2,until-time.time())))
                except queue.Empty:continue
                if reply.get('batch')==BATCH and reply.get('id')==key:
                    if reply.get('error')=='retry':raise TimeoutError('B reported a transient archive failure')
                    if reply.get('error'):raise RuntimeError('B rejected '+op)
                    return reply['result']
        raise TimeoutError('archive RPC deadline')

    def archive(self,row,path):
        safe=clean_row(row);grant=self.call('permit',safe)
        if grant is not None:put(path,grant)
        return self.call('commit',safe)

class ServiceB:
    def __init__(self,run,keys,deadline):
        self.db=run/'service';self.db.mkdir(exist_ok=True)
        self.hub=Hub()
        self.req=Channel(keys,'request',deadline).listen()
        self.reply=Channel(keys,'reply',deadline)
        self.workers={k:queue.Queue(maxsize=16) for k in ('permit','commit')}
        if not self.req.opened.wait(90):raise TimeoutError('request listener unavailable')
        self.room_lock=threading.Lock()
        for name,tasks in self.workers.items():
            threading.Thread(target=self.worker,args=(name,tasks),daemon=True).start()
        threading.Thread(target=self.dispatch,daemon=True).start()

    def dispatch(self):
        while time.time()<self.req.deadline:
            try:e=self.req.messages.get(timeout=1)
            except queue.Empty:continue
            try:
                op=e['op'];r=clean_row(e['row']);key=rpc_key(op,r)
                if e.get('batch')!=BATCH or e['id']!=key or op not in self.workers:continue
                self.workers[op].put((key,r),timeout=8)
            except (KeyError,ValueError,TypeError,queue.Full):continue

    def worker(self,op,tasks):
        while time.time()<self.req.deadline:
            try:key,r=tasks.get(timeout=1)
            except queue.Empty:continue
            cached=self.db/(key+'.json')
            try:
                with self.room_lock:
                    binding=self.db/'A-room.json'
                    if binding.exists():
                        if json.loads(binding.read_bytes())!=r['room']:raise ValueError('foreign room')
                    elif r['revision']==0 and op=='permit':atomic(binding,encode(r['room']))
                    else:raise ValueError('missing opening')
                if cached.exists() and (op=='commit' or time.time()-cached.stat().st_mtime<180):
                    result=json.loads(cached.read_bytes())
                else:
                    result=self.hub.batch(r) if op=='permit' else self.hub.fixed('A',r)
                    atomic(cached,encode(result))
                self.reply.post(dict(batch=BATCH,id=key,result=result))
            except Exception as exc:
                # Only a fixed, non-secret error type crosses the channel.
                atomic(self.db/'last-error.json',encode(dict(op=op,error=type(exc).__name__,rev=r['revision'])))
                try:self.reply.post(dict(batch=BATCH,id=key,error='archive_failed'),budget=15)
                except Exception:pass

    def archive(self,row,path):
        safe=clean_row(row);grant=self.hub.batch(safe)
        if grant is not None:put(path,grant)
        return self.hub.fixed('B',safe)

def main(cfg,root,run,lane,hours):
    os.umask(0o077)
    run.mkdir(mode=0o700,parents=True,exist_ok=True)
    (run/'service.lock').open('x').close()
    deadline=time.time()+hours*3600
    # Protect against resurrecting or silently extending an expired batch.
    conf=json.loads(cfg.read_bytes());deadline=min(deadline,conf['deadline'])
    if deadline<=time.time() or conf['batch']!=BATCH:raise ValueError('expired configuration')
    channel=Channel(cfg,'alert'+lane,deadline)
    seq=0
    event_lock=threading.Lock()
    def announce(kind,rev=0,code=''):
        nonlocal seq
        with event_lock:
            seq+=1
            event=dict(batch=BATCH,lane=lane,seq=seq,utc=time.time(),kind=kind,revision=rev,code=code)
            atomic(run/'last-event.json',encode(event))
            if lane=='B' and kind=='failed':
                threading.Thread(target=route.hub.record_failure,args=('B',event),daemon=True).start()
            channel.post(event,budget=60)
    # The coordinator must receive the synthetic failure before arming this lane.
    proof=conf['probe'][lane]
    route=ServiceB(run,cfg,deadline) if lane=='B' else RelayA(cfg,deadline)
    arming=Channel(cfg,'arm'+lane,deadline).listen()
    if not arming.opened.wait(90):raise TimeoutError('could not subscribe to batch start')
    atomic(run/'prepared.json',encode(dict(batch=BATCH,lane=lane,deadline=deadline)))
    arm=run/'arm.json'
    channel.post(dict(batch=BATCH,lane=lane,kind='probe',challenge=proof))
    bootstrap_deadline=min(deadline,time.time()+1200)
    while not arm.exists() and time.time()<bootstrap_deadline:
        try:e=arming.messages.get(timeout=2)
        except queue.Empty:continue
        if e.get('batch')==BATCH and e.get('lane')==lane and e.get('kind')=='arm' and e.get('challenge')==proof:
            atomic(arm,encode(e))
    arming.stop.set()
    if not arm.exists():raise TimeoutError('coordinator did not verify both probes')
    if json.loads(arm.read_bytes()).get('challenge')!=proof:raise ValueError('wrong arming proof')
    atomic(run/'archive-ready.json',encode(dict(batch=BATCH,lane=lane,deadline=deadline)))
    announce('started')
    child=subprocess.Popen([sys.executable,str(Path(__file__).with_name('one_game.py')),str(root),str(run),lane,str(int(deadline-time.time()))])
    rev=0;local_done=False
    producer_over=threading.Event()
    def observe_producer():
        last_heartbeat=0
        while time.time()<deadline:
            state=run/'producer.json'
            s=json.loads(state.read_bytes()) if state.exists() else {}
            revision=s.get('revision',0)
            try:
                if child.poll() is not None or s.get('kind')=='failed':
                    good=s.get('kind')=='completed' and child.returncode==0
                    announce('completed' if good else 'failed',revision,'' if good else s.get('code') or 'PROCESS_EXIT')
                    producer_over.set()
                    return
                if time.time()-last_heartbeat>=120:
                    announce('heartbeat',revision);last_heartbeat=time.time()
            except (OSError,TimeoutError):
                # The coordinator independently detects silence. Keep the local event for diagnosis.
                pass
            time.sleep(2)
    threading.Thread(target=observe_producer,name='producer-alert',daemon=True).start()
    remote_done=threading.Event()
    if lane=='B':
        remote=Channel(cfg,'alertA',deadline).listen()
        def observe_a():
            while time.time()<deadline and not remote_done.is_set():
                try:e=remote.messages.get(timeout=1)
                except queue.Empty:continue
                if e.get('batch')!=BATCH or e.get('lane')!='A':continue
                if e.get('kind')=='failed':
                    threading.Thread(target=route.hub.record_failure,args=('A',e),daemon=True).start()
                if e.get('kind') in ('drained','completed'):remote_done.set()
        threading.Thread(target=observe_a,daemon=True).start()
    try:
        while time.time()<deadline:
            state=run/'producer.json'
            status=json.loads(state.read_bytes()) if state.exists() else {}
            rev=status.get('revision',rev)
            if not local_done:
                tickets=sorted((run/'spool'/'queue').glob('*.json'),key=lambda p:(p.stem=='final',p.name))
                if tickets:
                    ticket=tickets[0];r=json.loads(ticket.read_bytes())
                    receipt=route.archive(r,run/'spool'/'queue'/r['file'])
                    confirm(run/'spool',lane,r,receipt)
                elif child.poll() is not None and producer_over.is_set():
                    local_done=True
                    if lane=='A':announce('drained',rev)
            if local_done and (lane=='A' or remote_done.is_set()):break
            time.sleep(0.5 if not local_done else 2)
        if not local_done:raise TimeoutError('batch deadline')
    except BaseException as exc:
        atomic(run/'archive-failure.json',encode(dict(lane=lane,code='UPLOAD_TIMEOUT',type=type(exc).__name__,utc=time.time())))
        try:announce('failed',rev,'UPLOAD_TIMEOUT')
        except Exception:pass
        # B continues serving the independent A room until A ends or the bounded deadline.
        if lane=='B':
            while time.time()<deadline and not remote_done.wait(3):pass
        raise

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('lane',choices='AB');p.add_argument('config',type=Path);p.add_argument('runtime',type=Path);p.add_argument('run',type=Path);p.add_argument('--hours',type=int,default=12);a=p.parse_args()
    if not 1<=a.hours<=24:raise ValueError('invalid time budget')
    main(a.config.resolve(),a.runtime.resolve(),a.run.resolve(),a.lane,a.hours)

