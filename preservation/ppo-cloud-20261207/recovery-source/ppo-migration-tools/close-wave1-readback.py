"""Independently collect pinned image receipts using the existing cloud result permit."""
import json
import os
import runpy
import time
from pathlib import Path
os.umask(0o077)
w=Path(__file__).resolve().parent;b=w.parent
lib=runpy.run_path(str(w/'hf-read-results.py'))
seat='old-table-observer';r=b/'receipts'/seat
expected={row['batch']:row for row in lib['load'](b/'receipts/ppo/hf-old-wave1-intake.json')['rows'] if row['batch'].endswith('-images')}
assert len(expected)==2
target=next(x for x in lib['permit']('results')['items'] if x['seat']=='old-wave1')
deadline=time.monotonic()+480
while time.monotonic()<deadline:
    rows=json.loads(lib['get'](target,131072))['items']
    for item in rows:
        n=item['batch']
        if n not in expected:continue
        x=expected[n];assert item['path']==x['objectPath'] and item['sha256']==x['sha256'] and item['bytes']==x['bytes']
        assert item['repo']=='rualoud/starcraftai' and item['fullGetVerified'] and item['idempotency']=={'verified':True,'addedObjects':0}
        dest=r/(n+'.hf-fixed.json')
        if dest.exists():assert lib['load'](dest)==item
        else:lib['write'](dest,item)
    if all((r/(n+'.hf-fixed.json')).exists() for n in expected):break
    time.sleep(20)
else:raise SystemExit('waiting for original worker fixed GET')
print('verified both image objects',flush=True)
