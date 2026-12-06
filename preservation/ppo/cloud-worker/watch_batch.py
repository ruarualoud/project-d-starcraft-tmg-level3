"""Local bounded receiver supervisor. Report a startup or listener loss even before the first heartbeat."""
import json
from pathlib import Path
import subprocess
import sys
import time
from alarm import BATCH,accept

def run(config,directory):
    conf=json.loads(config.read_bytes());directory.mkdir(parents=True,exist_ok=True)
    deadline=conf['deadline'];start=time.time()
    child=subprocess.Popen([sys.executable,str(Path(__file__).with_name('coordinator.py')),str(config),str(directory)])
    code='ALERT_CHANNEL_LOST'
    try:
        while time.time()<deadline:
            ended=child.poll()
            if ended is not None:
                if ended==0 and all((directory/(lane+'.json')).exists() and json.loads((directory/(lane+'.json')).read_bytes()).get('kind') in ('completed','failed') for lane in ('A','B')):return
                break
            if not (directory/'armed.json').exists() and time.time()-start>1200:
                code='NO_START';break
            time.sleep(5)
        else:code='DEADLINE'
    finally:
        if child.poll() is None:
            child.terminate()
            try:child.wait(timeout=10)
            except subprocess.TimeoutExpired:child.kill();child.wait()
    for lane in ('A','B'):
        f=directory/(lane+'.json');s=json.loads(f.read_bytes()) if f.exists() else {}
        if s.get('kind') in ('failed','completed'):continue
        accept(directory,dict(batch=BATCH,lane=lane,kind='failed',code=code,seq=s.get('seq',-1)+1,revision=s.get('revision',0)))
    raise SystemExit(1)

if __name__=='__main__':run(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve())

