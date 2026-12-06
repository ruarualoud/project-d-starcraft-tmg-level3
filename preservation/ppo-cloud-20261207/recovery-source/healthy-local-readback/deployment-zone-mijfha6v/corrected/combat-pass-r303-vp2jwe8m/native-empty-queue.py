import subprocess,json,signal,sys,os,time
from pathlib import Path
w,d,old,prior=map(Path,sys.argv[1:])
def owns(pid,script):
 ps=subprocess.run(['ps','-p',str(pid),'-o','command='],text=True,capture_output=True);return ps.returncode==0 and script in ps.stdout
queue=[(59638,'two-v4.py'),(82637,'driver.py'),(90131,'cold-after-profile.py')]
(d/'native-empty-queued.public.json').write_text(json.dumps({'pid':os.getpid(),'after':[x[0] for x in queue],'runOn':'R34 archive','maxActiveSecondsPer53':8,'trainingTruth':False},indent=2)+'\n')
while any(owns(pid,s) for pid,s in queue):time.sleep(45)
try:
 with (d/'native-empty-fields.log').open('x') as f:
  p=subprocess.Popen(['nice','-n','19','node',str(d/'native-empty-fields.mjs'),str(w),str(d),str(old)],cwd=w,stdout=f,stderr=subprocess.STDOUT,start_new_session=True)
  while True:
   try:
    rc=p.wait(timeout=8)
    if rc:raise RuntimeError('native archive verification exited '+str(rc))
    break
   except subprocess.TimeoutExpired:
    try:os.killpg(p.pid,signal.SIGSTOP)
    except ProcessLookupError:continue
    time.sleep(45)
    try:os.killpg(p.pid,signal.SIGCONT)
    except ProcessLookupError:pass
except Exception as e:
 (d/'native-empty-failure.public.json').write_text(json.dumps({'message':str(e)})+'\n');raise
