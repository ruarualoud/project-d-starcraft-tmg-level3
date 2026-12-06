"""One bounded cloud lane. Run two lanes in independent cloud tasks with one start time."""
import argparse
import json
import os
from pathlib import Path
import selectors
import resource
import signal
import subprocess
import tempfile
import time

from private_hub import Hub, digest

PIN='4aae39ea06057e465235ee8308ec02e84510cfe6'
NAME='ppo-v31-public-r30-r42-0eb1dfa313fe3085.json.gz'
FIXTURE='0eb1dfa313fe3085371b15fedc63f8fa169b6cb131423fb179255ba209fd572e'

def reply(proc, timeout=160):
    with selectors.DefaultSelector() as sel:
        sel.register(proc.stdout,selectors.EVENT_READ)
        if not sel.select(timeout): raise TimeoutError('native worker deadline')
    line=proc.stdout.readline()
    if not line: raise RuntimeError(f'worker exited early, status {proc.poll()}')
    return json.loads(line)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--lane',choices=('A','B'),required=True)
    p.add_argument('--scope',required=True)
    p.add_argument('--start-at',required=True,type=float,help='UTC Unix time for both lanes')
    p.add_argument('--workdir',type=Path,required=True)
    args=p.parse_args()
    base=args.workdir.resolve()
    base.mkdir(parents=True,exist_ok=True)
    hub=Hub('rualoud/starcraftai',args.scope,args.lane)
    hub.head()
    blob=hub.file(PIN,NAME)
    if blob is None or digest(blob)!=FIXTURE: raise ValueError('frozen replay input not available')
    local=Path(tempfile.mkdtemp(dir=base,prefix='boot-'))
    fixture=local/NAME; fixture.write_bytes(blob)
    source=Path(__file__).resolve().parent
    steps=[]; events=[]
    def cgroup_memory():
        data={}
        for name in ('current','peak','max'):
            p=Path('/sys/fs/cgroup/memory.'+name)
            if p.is_file():
                raw=p.read_text().strip()
                data[name]=int(raw) if raw.isdigit() else raw
        return data
    baseline=cgroup_memory()
    def record(event, **details):
        row={'event':event,'utc':time.time(),**details}
        events.append(row)
        print(json.dumps(row),flush=True)
    def run(stop, resume=None, interrupted=False):
        scratch=Path(tempfile.mkdtemp(dir=base,prefix='worker-'))
        cmd=['node',str(source/'native-replay.mjs'),str(source/'portable/starcraft-tmg-level3'),str(fixture),str(scratch),'42']
        if resume is not None: cmd.append(str(resume))
        env=dict(os.environ)
        env.pop('HF_token',None);env.pop('HF_TOKEN',None);env.pop('HUGGING_FACE_HUB_TOKEN',None)
        proc=subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env=env)
        try:
            ready=reply(proc,300)
            record('worker_ready',**ready)
            if resume is None:
                wait=args.start_at-time.time()
                if wait>1800: raise ValueError('barrier exceeds 30 minute limit')
                if wait>0: time.sleep(wait)
            final=None
            for revision in range(ready['revision']+1,stop+1):
                started=time.time(); proc.stdin.write('step\n');proc.stdin.flush()
                row=reply(proc)
                if row['revision']!=revision: raise ValueError('worker skipped revision')
                ck=(scratch/row['file']).read_bytes()
                t=time.monotonic();oid,fresh=hub.save(row,ck)
                entry={**row,'lane':args.lane,'commit':oid,'newLaneReceipt':fresh,'hubSeconds':time.monotonic()-t,'endToEndSeconds':time.time()-started,'stepStartedUtc':started,'stepEndedUtc':time.time(),'cgroupMemoryBytes':cgroup_memory(),'driverPeakRssKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss}
                steps.append(entry);record('step',**entry)
                final=(oid,row)
            if interrupted:
                proc.kill();status=proc.wait(timeout=10)
                if status!=-signal.SIGKILL: raise RuntimeError('expected interrupted worker')
                record('interrupted_after_commit',revision=stop,exitCode=status)
            else:
                proc.stdin.close()
                if proc.wait(timeout=15)!=0: raise RuntimeError('native worker failure')
            return final
        finally:
            if proc.poll() is None:
                proc.kill();proc.wait()
    if args.lane=='A':run(42)
    else:
        oid,row=run(36,interrupted=True)
        t=time.monotonic()
        restored,identity=hub.restore(36,oid)
        newboot=Path(tempfile.mkdtemp(dir=base,prefix='cold-'))
        checkpoint=newboot/'restored.json.gz';checkpoint.write_bytes(restored)
        record('restored_from_hub',commit=oid,checkpointHash=identity['checkpointHash'],bytes=len(restored),seconds=time.monotonic()-t)
        retry={**row,'blobSha256':digest(restored)}
        _,fresh=hub.save(retry,restored)
        if fresh: raise RuntimeError('redelivery created a duplicate')
        record('duplicate_suppressed',revision=36)
        run(42,resume=checkpoint)
    if [s['revision'] for s in steps]!=list(range(31,43)): raise AssertionError('invalid step sequence')
    report={'lane':args.lane,'scope':args.scope,'fixtureCommit':PIN,'fixtureSha256':FIXTURE,'cgroupAtStartBytes':baseline,'cgroupAtEndBytes':cgroup_memory(),'steps':steps,'events':events}
    path=local/'lane-report.json';path.write_text(json.dumps(report,indent=2))
    print(json.dumps({'report':str(path),'sha256':digest(path.read_bytes()),'complete':True}),flush=True)

if __name__=='__main__':
    main()

