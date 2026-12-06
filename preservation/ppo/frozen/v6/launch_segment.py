"""Detach exactly one bounded original-A supervisor after the existing encrypted R271 slot."""
import argparse,hashlib,json,os,subprocess,sys,time
from pathlib import Path
HERE=Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument('bootstrap',type=Path);p.add_argument('--sha256',required=True);a=p.parse_args();os.umask(0o077)
assert hashlib.sha256(a.bootstrap.read_bytes()).hexdigest()==a.sha256
ready=json.loads((HERE/'ready.safe.json').read_bytes());assert ready['offlinePassed'] is True
run=HERE/'production';run.mkdir(mode=0o700,exist_ok=True);claim=run/'launch.json'
fd=os.open(claim,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
with (run/'supervisor.private.log').open('ab') as log:
    proc=subprocess.Popen([sys.executable,'-u',str(HERE/'run_segment_a.py'),'--source-grant',str(a.bootstrap.resolve())],cwd=HERE,stdin=subprocess.DEVNULL,stdout=log,stderr=log,start_new_session=True)
record={'supervisorPid':proc.pid,'detached':True,'stdin':'DEVNULL','utc':time.time(),'bootstrapSha256':a.sha256}
with os.fdopen(fd,'w') as f:json.dump(record,f);f.flush();os.fsync(f.fileno())
print(json.dumps(record,separators=(',',':')))
