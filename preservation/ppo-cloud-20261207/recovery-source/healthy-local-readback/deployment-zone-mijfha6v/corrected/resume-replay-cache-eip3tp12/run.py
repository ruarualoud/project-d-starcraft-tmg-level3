import subprocess,sys,shutil
from pathlib import Path
w,d,src=map(Path,sys.argv[1:4])
for mode in ['before','trial']:
 with (d/(mode+'.log')).open('x') as log:
  subprocess.run(['/usr/bin/taskpolicy','-b',shutil.which('nice'),'-n','19',shutil.which('node'),str(d/'verify.mjs'),str(w),str(d),str(src),mode],stdout=log,stderr=subprocess.STDOUT,check=True)
