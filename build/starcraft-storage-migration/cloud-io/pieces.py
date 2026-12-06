from pathlib import Path as P
import subprocess,gzip,json,sys,time,os,zlib
d=P(__file__).resolve().parent;op=d.parents[1]/'starcraft-r27-oss-restore-20261206/operations';b=sys.argv[1];os.umask(0o077);idx=json.loads((d/(b+'-index.json')).read_bytes());fn=b+'.json.gz';dest=d/fn
def typecmd(command):
 p=d/(b+'-piece.command');p.write_text(command+'\n')
 z=subprocess.run([str(d/'paste-command'),str(p)],capture_output=True)
 if z.returncode:raise RuntimeError('Terminal focus '+str(z.returncode))
def read(pattern,role):
 return subprocess.run([str(op/'shell-controls'),'read',pattern,role,'0'],capture_output=True).stdout
def entered(raw):
 try:decoded=json.loads(gzip.decompress(raw))
 except EOFError:return False
 assert set(idx)==set(decoded)
 for h,j in decoded.items():assert j['key']==(json.loads(P(idx[h]).read_bytes()).get('objectKey') or 'starcraft/v1/objects/'+h)
 if not dest.exists():
  with dest.open('xb') as f:f.write(raw);f.flush();os.fsync(f.fileno())
 return True
if dest.exists():assert entered(dest.read_bytes());raise SystemExit(0)
typecmd('split -b 3600 -d '+fn+' '+b+'p');raw=b''
for i in range(80):
 n=b+'p'+str(i).zfill(2);part=d/n;download=P.home()/'Downloads'/n
 if not part.exists() and not download.exists():
  typecmd('cloudshell download '+n);acked=False
  for j in range(80):
   if download.is_file():break
   if not acked and b'matches 0' not in read('(^|/)'+n+'$','AXStaticText') and b'matches 0' not in read('^确认$','AXButton'):
    acked=subprocess.run([str(op/'shell-controls'),'press','^确认$','AXButton','0'],capture_output=True).returncode==0
   time.sleep(1)
 if not part.exists():
  if not download.is_file():raise RuntimeError('Waiting for part '+str(i))
  os.chmod(download,0o600);os.rename(download,part)
 assert 0<part.stat().st_size<=3600;raw+=part.read_bytes();print('secured piece',i+1,flush=True)
 if entered(raw):print('scoped artifact verified',len(idx),len(raw),flush=True);break
else:raise RuntimeError('did not receive a complete work order')
