"""Submit one reviewed encrypted object on the existing bounded worker and retain pinned proof."""
import argparse
import fcntl
import json
import os
import re
import runpy
import subprocess
import sys
import time
from datetime import datetime,timezone
from pathlib import Path
os.umask(0o077)
w=Path(__file__).resolve().parent
b=w.parent
core=runpy.run_path(str(w/'probe-fixed-on-worker.py'))
lib=core['lib']
def main():
    ap=argparse.ArgumentParser();ap.add_argument('seat',choices=['ai-new','old-table-observer','ppo','wave3'])
    ap.add_argument('batch');ap.add_argument('--slot',type=int,choices=range(2,17),required=True)
    args=ap.parse_args();seat=args.seat;batch=args.batch;n=args.slot
    assert re.fullmatch('[a-zA-Z0-9_.-]+',batch)
    req=lib['load'](b/'intake'/seat/(batch+'.hf-request.json'))
    assert req['seat']==seat and req['batch']==batch and req['requiredVisibility']=='private' and req['localVerified']
    file=Path(req['cipherPath']);sha=req['sha256'];assert re.fullmatch('[a-f0-9]{64}',sha)
    assert file.resolve().parent==(b/'intake'/seat).resolve() and file.stat().st_size==req['bytes']
    dest=b/'receipts'/seat/(batch+'.hf-fixed.json')
    deadline=time.monotonic()+900
    with (w/'hf-lease/rolling-slots.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        boot=lib['permit']('rolling')
        assert req['dataset']==boot['repo'] and req['objectPath'].startswith(boot['prefixes']['old-wave1' if seat=='old-table-observer' else seat].rstrip('/')+'/')
        previous=w/'hf-lease'/('rolling-slot-'+str(n-1)+'.response.gpg')
        slot=core['decoded'](previous.read_bytes())['next']
        assert slot['slot']==n
        body=dict(seat='old-wave1' if seat=='old-table-observer' else seat,batch=batch,bytes=req['bytes'],sha256=sha,objectPath=req['objectPath'],category='approved-gpg')
        raw=json.dumps(body,separators=(',',':')).encode().ljust(2048,b' ');assert len(raw)==2048
        before=core['utc']();http=core['submit'](slot['req'],raw)
        raw=core['poll'](slot['grant'],bool,deadline)
        reply=core['decoded'](raw)
        assert reply['version']==1 and reply['slot']==n and reply['batch']==batch and reply['sha256']==sha and reply['bytes']==req['bytes']
        saved=w/'hf-lease'/('rolling-slot-'+str(n)+'.response.gpg')
        if saved.exists():assert saved.read_bytes()==raw
        else:
            with saved.open('xb') as f:f.write(raw)
        if reply['put'] is not None:
            subprocess.run([sys.executable,'-B',str(w/'hf-seat-transfer.py'),seat,'--batch',batch,'--rolling-slot',str(n)],check=True)
        def ready(raw):return any(x['slot']==n for x in json.loads(raw)['items'])
        results=json.loads(core['poll'](boot['results'],ready,deadline))
        row=next(x for x in results['items'] if x['slot']==n)
        assert row['fullGetVerified'] and row['batch']==batch and row['sha256']==sha and row['bytes']==req['bytes']
        assert row['repo']==req['dataset'] and row['path']==req['objectPath'] and re.fullmatch('[a-f0-9]{40}',row['commit'])
        if reply['put'] is None:assert row['addedObjects']==0
        receipt=dict(row,workerRun=boot['run'],requestHttp=http,requestedAt=before,verifiedAt=core['utc'](),duplicateProbe=reply['put'] is None)
        if dest.exists():
            prior=lib['load'](dest)
            assert all(row[k]==prior[k] for k in ('commit','sha256','bytes','path'))
            if n!=prior['slot']:
                receipt['firstSlot']=prior.get('firstSlot',prior['slot'])
                receipt['firstAddedObjects']=prior.get('firstAddedObjects',prior['addedObjects'])
        lib['write'](dest,receipt)
        print(batch,'fixed',row['commit'],'slot',n,'added',row['addedObjects'],flush=True)
if __name__=='__main__':main()
