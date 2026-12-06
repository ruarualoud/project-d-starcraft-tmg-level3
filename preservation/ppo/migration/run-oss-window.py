"""Run the assigned second batch after the AI source window and the current PPO transfer."""
import fcntl
import json
import subprocess
import sys
import time
from pathlib import Path
w=Path(__file__).resolve().parent
base=w.parent
trigger=base/'receipts/ai-new/source-rescue-01.oss-get.json'
cutoff=time.monotonic()+3600
while not trigger.is_file():
    if time.monotonic()>=cutoff:raise SystemExit('the allocated transfer window has not opened')
    time.sleep(5)
assert json.loads(trigger.read_bytes())['fullIndependentGET']
current=base/'cloud-io/3a4c131370d02a0da33fa0704ab79cee6bc060d5c2d566b2f85168a1e8212652-ledger/transfer.lock'
with current.open('a') as lock:
    while True:
        try:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            break
        except BlockingIOError:
            if time.monotonic()>=cutoff:raise SystemExit('prior transfer in flight')
            time.sleep(5)
for label in ('transfer','retry'):
    subprocess.run([sys.executable,'-B',str(base/'cloud-io/transfer.py'),'scmdec06b','ppo'],check=True)
    print('completed',label,flush=True)
