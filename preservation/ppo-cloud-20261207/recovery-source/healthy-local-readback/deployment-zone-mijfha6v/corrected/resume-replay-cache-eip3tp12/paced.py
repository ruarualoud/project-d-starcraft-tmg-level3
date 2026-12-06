import subprocess,sys,time,os,signal,shutil
from pathlib import Path
w,d,src=map(Path,sys.argv[1:4])
oldpid=3227
args=subprocess.check_output(['ps','-p',str(oldpid),'-o','args='],text=True).split()
assert args[0].endswith('/node') and str(d/'verify.mjs') in args and args[-1]=='before'
assert not (d/'before.public.json').exists() and not (d/'trial.public.json').exists()
os.kill(oldpid,signal.SIGTERM)
for _ in range(60):
 if subprocess.run(['ps','-p',str(oldpid)],capture_output=True).returncode:break
 time.sleep(.25)
else:raise RuntimeError('previous isolated diagnostic has not ended')
for mode in ['before','trial']:
 with (d/(mode+'-paced.log')).open('x') as log:
  cmd=[shutil.which('nice'),'-n','8',shutil.which('node'),str(d/'verify.mjs'),str(w),str(d),str(src),mode]
  p=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT)
  try:
   while p.poll() is None:
    try:p.wait(timeout=2.5)
    except subprocess.TimeoutExpired:
     p.send_signal(signal.SIGSTOP);time.sleep(6);p.send_signal(signal.SIGCONT)
   if p.returncode!=0:raise RuntimeError(mode+' failed ('+str(p.returncode)+')')
  finally:
   if p.poll() is None:p.send_signal(signal.SIGCONT);p.terminate();p.wait()
 print(mode+' completed on the restored archive',flush=True)
