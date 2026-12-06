from pathlib import Path as P
import subprocess,sys,os,json,gzip,time
os.umask(0o077);d=P(__file__).resolve().parent;op=d.parents[1]/'starcraft-r27-oss-restore-20261206/operations';b=sys.argv[1];dest=d/(b+'.json.gz');idx=json.loads((d/(b+'-index.json')).read_bytes())
if dest.exists():assert set(json.loads(gzip.decompress(dest.read_bytes())))==set(idx);raise SystemExit(0)
name=b+'.pad'
def typecmd(text):
 file=d/(b+'-pad.command');file.write_text(text+'\n');z=subprocess.run([str(d/'paste-command'),str(file)],capture_output=True);assert z.returncode==0
def ui(pattern,role):return subprocess.run([str(op/'shell-controls'),'read',pattern,role,'0'],capture_output=True).stdout
source=P.home()/'Downloads'/name
if not source.exists():
 typecmd("python3 -c \"from pathlib import Path; b=Path('"+b+".json.gz').read_bytes(); Path('"+name+"').write_bytes(b.ljust((len(b)+16383)//16384*16384,bytes(1)))\"")
 typecmd('cloudshell download '+name);confirmed=False
 for _ in range(140):
  if source.is_file():break
  if not confirmed and b'matches 0' not in ui('^/home/shell/'+b+'[.]pad$','AXStaticText') and b'matches 0' not in ui('^确认$','AXButton'):
   confirmed=subprocess.run([str(op/'shell-controls'),'press','^确认$','AXButton','0'],capture_output=True).returncode==0
  time.sleep(1)
assert source.is_file(),'Official file transfer pending';os.chmod(source,0o600);raw=source.read_bytes();assert len(raw)%16384==0;orders=json.loads(gzip.decompress(raw));assert set(orders)==set(idx)
for h,j in orders.items():assert j['key']==(json.loads(P(idx[h]).read_bytes()).get('objectKey') or 'starcraft/v1/objects/'+h)
os.rename(source,dest);print('received and validated',b,len(idx),len(raw),flush=True)
