import json,os,sys,subprocess,time,shutil
from pathlib import Path
w,c,s,archives,launch=map(Path,sys.argv[1:6]);trial_pid=int(sys.argv[6]);node=shutil.which('node');read=lambda p:json.loads(p.read_bytes())
src=read(c/'source.public.json');room=Path(src['liveRoom']);marker=c/'cache-boundaries.public.json'
while not marker.exists():
 row=subprocess.run(['ps','-p',str(trial_pid),'-o','command='],capture_output=True,text=True)
 if str(c/'verify-trial.mjs') not in row.stdout:
  if marker.exists():break
  raise RuntimeError('trial exited before the cache and visibility checks passed')
 time.sleep(5)
assert (room/'failure.public.json').read_bytes()==(c/'failure.public.json').read_bytes()
proof=read(c/'verification-trial.public.json');assert proof['stateHash']==src['stateHash'] and proof['receiptHash']==src['receiptHash']
subprocess.run([sys.executable,str(c/'promote.py'),str(w),str(c)],check=True)
for path in proof['sourceHashes']:subprocess.run([node,'--check',str(w/path)],check=True)
with (c/'product-readback.log').open('x') as out:subprocess.run(['nice','-n','10',node,str(c/'product-readback.mjs'),str(w),str(c)],check=True,stdout=out,stderr=subprocess.STDOUT)
with (c/'release.log').open('x') as out:subprocess.run([sys.executable,'-u',str(c/'release-and-watch.py'),str(c),str(room),str(s/'mirror-state'),str(archives),str(w),str(launch)],check=True,stdout=out,stderr=subprocess.STDOUT)
