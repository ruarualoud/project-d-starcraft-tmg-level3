"""Run the continuous lane with a local outbox for the single HF writer."""
import argparse,hashlib,json,os,resource,selectors,subprocess,tempfile,time
from pathlib import Path
def memory():
    r={}
    for k in ('current','peak','max'):
        p=Path('/sys/fs/cgroup/memory.'+k)
        if p.is_file():
            v=p.read_text().strip();r[k]=int(v) if v.isdigit() else v
    return r
def readrow(proc,timeout):
    with selectors.DefaultSelector() as s:
        s.register(proc.stdout,selectors.EVENT_READ)
        if not s.select(timeout): raise TimeoutError("native replay timed out")
    return json.loads(proc.stdout.readline())
p=argparse.ArgumentParser()
for k in ('runtime','fixture','out','scope'): p.add_argument('--'+k,required=True)
p.add_argument('--start-at',type=float,required=True);a=p.parse_args()
f=Path(a.fixture).resolve();root=Path(a.runtime).resolve();out=Path(a.out).resolve()
assert hashlib.sha256(f.read_bytes()).hexdigest()=='0eb1dfa313fe3085371b15fedc63f8fa169b6cb131423fb179255ba209fd572e'
out.mkdir(parents=True,exist_ok=True);out=Path(tempfile.mkdtemp(dir=out,prefix='laneA-'))
assert not any(os.environ.get(k) for k in ('HF_TOKEN','HF_token','HUGGING_FACE_HUB_TOKEN'))
baseline=memory(); rows=[]
cmd=['node',str(root/'native-replay.mjs'),str(root/'portable/starcraft-tmg-level3'),str(f),str(out),'42']
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
try:
    ready=readrow(proc,300);assert ready['revision']==30
    print(json.dumps(ready),flush=True)
    wait=a.start_at-time.time()
    if wait>1200: raise ValueError("barrier too far away")
    if wait>0: time.sleep(wait)
    for rev in range(31,43):
        start=time.time();proc.stdin.write('step\n');proc.stdin.flush()
        row=readrow(proc,300);assert row['revision']==rev
        data=(out/row['file']).read_bytes()
        assert len(data)==row['bytes'] and hashlib.sha256(data).hexdigest()==row['blobSha256']
        done=time.time()
        x=dict(row,lane='A',stepStartedUtc=start,stepEndedUtc=done,endToEndSeconds=done-start,stepToLocalSpoolSeconds=done-start,driverPeakRssKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,cgroupMemoryBytes=memory())
        rows.append(x)
        with (out/'outbox.ndjson').open('a') as log:
            log.write(json.dumps(x)+'\n');log.flush();os.fsync(log.fileno())
        print('SCA_ROW '+json.dumps(x,separators=(',',':')),flush=True)
    proc.stdin.close();assert proc.wait(30)==0
finally:
    if proc.poll() is None:proc.kill();proc.wait()
report=dict(lane='A',scope=a.scope,fixtureSha256=hashlib.sha256(f.read_bytes()).hexdigest(),fixtureCommit='4aae39ea06057e465235ee8308ec02e84510cfe6',cgroupAtStartBytes=baseline,cgroupAtEndBytes=memory(),storage='async relay',steps=rows,events=[])
dest=out/'lane-report.json';dest.write_text(json.dumps(report,indent=2));print('A_REPORT',dest,hashlib.sha256(dest.read_bytes()).hexdigest(),flush=True)
