"""Finite local observer for live workers stuck behind the archive queue."""
import argparse
import fcntl
import json
import os
from pathlib import Path
import subprocess
import sys
import time
from alarm import LOSS_CODES,notify
from checkpoint import atomic,encode

def state_after(previous,event,now,window):
    if event.get('kind') not in ('started','heartbeat'):
        return previous,False
    revision=event['revision']
    if previous is None or revision>previous['revision']:
        return dict(revision=revision,since=event['seenUtc'],warned=False),False
    if revision!=previous['revision'] or previous['warned'] or now-previous['since']<window:
        return previous,False
    # A missing heartbeat is already handled by the independent lost-worker alarm.
    if now-event['seenUtc']>=600:
        return previous,False
    return dict(previous,warned=True),True

def run(directory,window):
    os.umask(0o077)
    read=lambda f:json.loads(f.read_bytes()) if f.is_file() else None
    root=directory.resolve()
    lock=(root/'progress-watch.lock').open('a');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    deadline=read(root/'listening.json')['deadline']
    while time.time()<deadline:
        terminal=0
        for lane in ('A','B'):
            event=read(root/(lane+'.json'))
            if not event:continue
            if event['kind'] in ('failed','completed'):
                if event.get('code') not in LOSS_CODES:terminal+=1
                continue
            path=root/(lane+'-progress-watch.json');previous=read(path);now=time.time()
            current,warning=state_after(previous,event,now,window)
            if current!=previous:atomic(path,encode(current))
            if warning:
                alert=root/(lane+'-stall-r'+str(current['revision'])+'.json')
                if alert.exists():continue
                body=dict(lane=lane,revision=current['revision'],code='NO_PROGRESS',since=current['since'],utc=now)
                atomic(alert,encode(body))
                message=f"{lane} 路心跳仍在，最近 {window//60} 分钟检查点停在 R{current['revision']}。请检查原房归档队列。"
                atomic(alert,encode(dict(body,notification=notify(message))))
                if sys.platform=='darwin' and os.environ.get('PAIR_ALERT_DIALOG')=='1':
                    subprocess.Popen([sys.executable,str(Path(__file__).with_name('notify-recovery.py')),str(alert)],stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True)
        if terminal==2:return
        time.sleep(min(10,max(.1,deadline-time.time())))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('directory',type=Path);p.add_argument('--window',type=int,default=5400)
    args=p.parse_args();run(args.directory,args.window)
