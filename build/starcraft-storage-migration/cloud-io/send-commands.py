from pathlib import Path as P
import subprocess,sys,time
d=P(__file__).resolve().parent;op=d.parents[1]/'starcraft-r27-oss-restore-20261206/operations'
for i in range(int(sys.argv[2])):
 f=d/(sys.argv[1]+'-'+str(i)+'.command')
 for attempt in range(2):
  p=subprocess.run([str(d/'paste-command'),str(f)]+(['--clear'] if i==0 else []),capture_output=True)
  if p.returncode==0:break
  if p.returncode!=6:break
  subprocess.run(['/usr/bin/osascript','-e','tell application "Google Chrome" to activate']);time.sleep(.5)
 print('terminal step',i+1,p.returncode,flush=True)
 if p.returncode:raise SystemExit(1)
