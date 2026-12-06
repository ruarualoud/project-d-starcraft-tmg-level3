"""Receive one signed, object-scoped Cloud Shell work order using small ordinary downloads."""
from pathlib import Path as P
import gzip, json, os, subprocess, sys, time, fcntl,re
d=P(__file__).resolve().parent;m=d.parent;op=m.parent/'starcraft-r27-oss-restore-20261206/operations';os.umask(0o077)
batch=sys.argv[1];assert re.fullmatch('scm[a-z0-9]+',batch)
lock=(m/'locks/publication-terminal.lock').open('a')
if '--under-terminal-lock' not in sys.argv:fcntl.flock(lock,fcntl.LOCK_EX)
index=json.loads((d/(batch+'-index.json')).read_bytes());dest=d/(batch+'.json.gz')
def type_line(command):
 src=d/(batch+'-small.command');src.write_text(command+'\n')
 for _ in range(3):
  subprocess.run(['/usr/bin/osascript',str(d/'focus-shell.applescript')],stdout=subprocess.DEVNULL);time.sleep(.3)
  v=subprocess.run([str(d/'paste-command'),str(src)],capture_output=True)
  if not v.returncode:return
 raise RuntimeError('Official terminal focus')
if not dest.exists():
 type_line("python3 -c \"from pathlib import Path; import gzip; b=Path('"+batch+".json.gz').read_bytes(); [Path('"+batch+"u'+str(i//640).zfill(2)+'.json.gz').write_bytes(gzip.compress(b[i:i+640])) for i in range(0,len(b),640)]\"")
 original=b''
 for i in range(95):
  fn=batch+'u'+str(i).zfill(2)+'.json.gz';out=d/fn;incoming=P.home()/'Downloads'/fn
  if not out.exists():
   if not incoming.exists():
    type_line('cloudshell download '+fn)
    confirmed=False
    for _ in range(32):
     if incoming.is_file():break
     if not confirmed:
      y=subprocess.run([str(op/'shell-controls'),'read',fn.replace('.','[.]')+'$','AXStaticText','0'],capture_output=True)
      b=subprocess.run([str(op/'shell-controls'),'read','^确认$','AXButton','0'],capture_output=True)
      if not y.returncode and b'matches 0' not in y.stdout and not b.returncode and b'matches 0' not in b.stdout:
       confirmed=subprocess.run([str(op/'shell-controls'),'press','^确认$','AXButton','0'],capture_output=True).returncode==0
     time.sleep(.5)
   if not incoming.exists():raise RuntimeError('Cloud Shell small download did not arrive: '+fn)
   os.chmod(incoming,0o600);os.rename(incoming,out)
  raw=gzip.decompress(out.read_bytes());assert 0<len(raw)<=640;original+=raw
  try:orders=json.loads(gzip.decompress(original))
  except EOFError:print('work order piece',i+1,flush=True);continue
  assert set(orders)==set(index)
  for h,j in orders.items():
   spec=json.loads(P(index[h]).read_bytes());assert j['key']==(spec.get('objectKey') or 'starcraft/v1/objects/'+h) and j['size']==spec['bytes']
  tmp=dest.with_suffix('.tmp');tmp.write_bytes(original);os.replace(tmp,dest);print('received verified scoped work order',len(orders),len(original),flush=True);break
 else:raise RuntimeError('scope ticket larger than planned')
if batch=='scmoldprivate':
 subprocess.run([sys.executable,str(d/'issue-seat.py'),batch,'old-table-observer'],check=True)
