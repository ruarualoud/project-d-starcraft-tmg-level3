"""Bounded recovery of the reviewed R446 object. Reuses the existing signed worker ledger."""
import fcntl
import json
import os
import runpy
import subprocess
import sys
import time
from datetime import datetime,timezone
from pathlib import Path
os.umask(0o077)
w=Path(__file__).resolve().parent
r=w.parent/'receipts/ppo'
batch='ppo-legacy-r446-01'
out=r/'r446-background.json'
lib=runpy.run_path(str(w/'hf-read-results.py'))
def note(phase,**extras):
    lib['write'](out,dict(batch=batch,pid=os.getpid(),utc=datetime.now(timezone.utc).isoformat(),phase=phase,**extras))
def pinned():
    fixed=r/'hf-fixed-results.json'
    if fixed.exists():
        row=json.loads(fixed.read_bytes()).get(batch)
        if row and row['fullGetVerified'] and row['idempotency']=={'verified':True,'addedObjects':0}:return row
def main():
    with (w/'hf-lease/r446-recovery.lock').open('a') as guard:
        try:fcntl.flock(guard,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:return
        note('checking-existing-receipts')
        if not pinned():
            stage=r/'hf-transfers'/(batch+'.staging.json')
            if not stage.is_file():
                note('conditional-upload-from-existing-ciphertext')
                ret=subprocess.run([sys.executable,'-B',str(w/'hf-seat-transfer.py'),'ppo','--batch',batch])
                if ret.returncode and not pinned():
                    note('signed-transfer-needs-review',exitCode=ret.returncode);return
            note('staging-acknowledged-waiting-for-fixed-GET')
        until=time.monotonic()+1800
        while not pinned() and time.monotonic()<until:
            try:lib['collect']('results')
            except (OSError,RuntimeError,ValueError):pass
            if not pinned():time.sleep(30)
        row=pinned()
        note('pinned-full-get-and-zero-added-retry' if row else 'fixed-GET-deadline',fixed=row)
if __name__=='__main__':main()
