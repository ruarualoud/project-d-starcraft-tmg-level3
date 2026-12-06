"""Local event receiver. Only authenticated control messages enter the desktop watchdog."""
import argparse
import json
import os
from pathlib import Path
import queue
import threading
import time
from alarm import BATCH,accept,watchdog
from checkpoint import atomic,encode
from transport import Channel

def receive(config,root):
    settings=json.loads(config.read_bytes())
    if settings['batch']!=BATCH:raise ValueError('incorrect batch')
    deadline=settings['deadline']
    os.umask(0o077)
    root.mkdir(parents=True,exist_ok=True);inbox=root/'inbox';inbox.mkdir(exist_ok=True)
    routes={lane:Channel(config,'alert'+lane,deadline).listen() for lane in ('A','B')}
    for lane,route in routes.items():
        if not route.opened.wait(90):raise TimeoutError('control subscription unavailable for '+lane)
    was_armed=(root/'armed.json').exists()
    def lane_worker(lane,route):
        while time.time()<deadline:
            try:e=route.messages.get(timeout=2)
            except queue.Empty:continue
            if e.get('batch')!=BATCH or e.get('lane')!=lane:continue
            if e.get('kind')=='probe':
                if was_armed:continue
                if e.get('challenge')!=settings['probe'][lane]:continue
                sub=root/('probe-'+lane);sub.mkdir(exist_ok=True)
                accept(sub,dict(batch=BATCH,lane=lane,kind='failed',seq=1,revision=0,code='TEST_FAILURE'))
                atomic(sub/'verified.json',encode({'lane':lane,'challenge':e['challenge'],'verifiedUtc':time.time()}))
                if (root/'armed.json').exists():
                    try:Channel(config,'arm'+lane,deadline).post(dict(batch=BATCH,lane=lane,kind='arm',challenge=settings['probe'][lane]),budget=30)
                    except (TimeoutError,OSError):pass
                continue
            if e.get('kind') in ('started','heartbeat','completed','failed') and type(e.get('seq'))==int:
                # The watchdog uses local arrival, not the cloud clock. Replaying
                # the same old heartbeat after reconnect must not reset the timer.
                atomic(inbox/(lane+'-'+str(e['seq']).zfill(12)+'.json'),encode(e))
    for l,c in routes.items():threading.Thread(target=lane_worker,args=(l,c),daemon=True).start()
    atomic(root/'listening.json',encode({'batch':BATCH,'utc':time.time(),'deadline':deadline}))
    while time.time()<deadline and not (root/'armed.json').exists():
        if all((root/('probe-'+lane)/'verified.json').exists() for lane in ('A','B')):
            for lane in ('A','B'):
                Channel(config,'arm'+lane,deadline).post(dict(batch=BATCH,lane=lane,kind='arm',challenge=settings['probe'][lane]))
            atomic(root/'armed.json',encode({'batch':BATCH,'utc':time.time()}))
            break
        time.sleep(1)
    if (root/'armed.json').exists():watchdog(root,time.time(),deadline,600,follow_recontact=True)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('config',type=Path);p.add_argument('directory',type=Path)
    a=p.parse_args();receive(a.config.resolve(),a.directory.resolve())

