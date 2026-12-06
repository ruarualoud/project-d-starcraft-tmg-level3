"""Coordinator-side finite watchdog. Input files must come from the authenticated event adapter."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time

BATCH='cloud-selfplay-20261205-pair01'
KINDS={'started','heartbeat','failed','completed'}
LOSS_CODES={'WORKER_LOST','NO_START','ALERT_CHANNEL_LOST'}
CODES={'RELAY_QUOTA','PROCESS_EXIT','WORKER_LOST','NO_PROGRESS','UPLOAD_TIMEOUT','LOW_DISK','CHECKPOINT_ERROR','DEADLINE','TEST_FAILURE','NO_START','ALERT_CHANNEL_LOST'}

def write(path,value):
    temp=path.with_suffix('.partial')
    with temp.open('w') as f:
        json.dump(value,f,ensure_ascii=False);f.flush();os.fsync(f.fileno())
    os.replace(temp,path)

def notify(message):
    if sys.platform!='darwin':return 'journal'
    script='on run argv\n display notification (item 1 of argv) with title "StarCraft 云对局报警"\nend run'
    try:
        result=subprocess.run(['osascript','-e',script,message],timeout=8,capture_output=True)
        return 'accepted-by-macOS' if result.returncode==0 else 'journal-only'
    except (OSError,subprocess.TimeoutExpired):return 'journal-only'

def accept(root,event):
    lane=event.get('lane');kind=event.get('kind')
    if event.get('batch')!=BATCH or lane not in ('A','B') or kind not in KINDS:raise ValueError('unknown event')
    seq=event['seq'];rev=event['revision'];code=event.get('code','')
    if type(seq)!=int or type(rev)!=int or seq<0 or not 0<=rev<=4096:raise ValueError('invalid event identity')
    if kind=='failed' and code not in CODES:raise ValueError('unknown alarm code')
    p=root/(lane+'.json')
    prior=json.loads(p.read_bytes()) if p.exists() else None
    uncertain=prior is not None and prior.get('kind')=='failed' and prior.get('code') in LOSS_CODES
    if uncertain:
        # The locally synthesized loss reserved the next sequence number. A real
        # worker may legitimately present that same number on reconnection.
        if seq<prior['seq'] or (kind=='failed' and code==prior['code']):return False
        if kind in ('started','heartbeat') and abs(time.time()-event.get('utc',0))>600:return False
    elif prior and (prior['kind'] in ('failed','completed') or prior['seq']>=seq):return False
    state={'batch':BATCH,'lane':lane,'kind':kind,'revision':rev,'seq':seq,'seenUtc':time.time()}
    if kind=='failed':
        state['code']=code
        alarm=root/(lane+'-alarm.json')
        if alarm.exists():
            # Preserve the original notification and its independent user acknowledgement.
            alarm=root/(lane+'-alarm-'+code+'-'+str(seq)+'.json')
        if not alarm.exists():
            write(alarm,state)
            status=notify(f'{lane} 路 · {code} · 最近签收第 {rev} 步'+('（模拟测试）' if code=='TEST_FAILURE' else ''))
            write(alarm,dict(state,notification=status))
            dialog=Path(__file__).with_name('notify-recovery.py')
            if code!='TEST_FAILURE' and sys.platform=='darwin' and dialog.is_file() and os.environ.get('PAIR_ALERT_DIALOG')=='1':
                try:
                    subprocess.Popen([sys.executable,str(dialog),str(alarm.resolve())],stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True)
                except OSError:
                    write(root/(lane+'-dialog.json'),dict(status='unavailable',utc=time.time()))

        print(json.dumps(state),flush=True)
    if uncertain and kind in ('started','heartbeat','completed'):
        write(root/(lane+'-recontact-'+str(seq)+'.json'),dict(state,sourceUtc=event.get('utc'),previousAlarmUtc=prior['seenUtc']))
    write(p,state)
    return True

def watchdog(root,start,deadline,stale,follow_recontact=False):
    root.mkdir(mode=0o700,parents=True,exist_ok=True)
    inbox=root/'inbox';inbox.mkdir(exist_ok=True)
    while True:
        for p in sorted(inbox.glob('*.json')):
            try:accept(root,json.loads(p.read_bytes()))
            except (KeyError,ValueError):p.rename(p.with_suffix('.invalid'));continue
            p.unlink()
        ended=0
        for lane in ('A','B'):
            p=root/(lane+'.json');s=json.loads(p.read_bytes()) if p.exists() else {}
            if s.get('kind') in ('failed','completed'):
                if not (follow_recontact and s.get('code') in LOSS_CODES and time.time()<deadline):ended+=1
                continue
            now=time.time()
            if now>=deadline or now-s.get('seenUtc',start)>stale:
                code='DEADLINE' if now>=deadline else ('WORKER_LOST' if s else 'NO_START')
                accept(root,dict(batch=BATCH,lane=lane,kind='failed',seq=s.get('seq',-1)+1,revision=s.get('revision',0),code=code))
        if ended==2:return
        time.sleep(min(2,max(.1,deadline-time.time())))

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('directory',type=Path)
    p.add_argument('--deadline',type=float,required=True)
    p.add_argument('--silence',type=int,default=600)
    a=p.parse_args();watchdog(a.directory,time.time(),a.deadline,a.silence)

