from common import *
import zlib,collections,re,sqlite3,fcntl,time,shutil
base=B/'old-evidence';target=B/'restored-old';who=sys.argv[1]
groups={'original':['original-authority','original-player1','original-player2','original-observer-frozen','original-legality','preparing'],'restart':['restart-authority','restart-player1','restart-player2','restart-observer-context','laboratory']}[who]
limited=len(sys.argv)>2 and sys.argv[2]=='limited'
if limited:groups=['original-authority','original-player1','original-player2']
guard=(B/(who+'-restore.lock')).open('a');fcntl.flock(guard,fcntl.LOCK_EX)
quota=4*1024**2
counts={}; failures=[]
if limited and shutil.disk_usage(B).free < 252208302+600*1024**2:raise SystemExit('space insufficient for original room')

for group in groups:
 done=B/(group+'.verified.json')
 if done.exists():
  counts[group]=read(done);continue
 ds=read(base/(group+'.manifest.json'));n=tot=0
 for v in ds:
  name=v['path'];dest=target/name
  # Keep bulky peripheral restart experiments content-addressed, with complete verification.
  write=(who=='original' or group.startswith('restart-') and (group!='restart-observer-context' or name.endswith(('human-pause.public.json','report-input-prefix.public.json','launch.public.json'))))
  dest.parent.mkdir(parents=True,exist_ok=True) if write else None
  h=hashlib.sha256();z=0
  if write and dest.exists():
   if hashfile(dest)!=v['sha']:raise ValueError('existing copy mismatch')
   n+=1;tot+=v['size'];continue
  out=dest.open('xb') if write else None
  try:
   for hx in v['chunks']:
    source=base/'chunks'/hx[:2]/hx[2:]
    if limited:time.sleep(max(source.stat().st_size,min(1048576,v['size']-z))/quota)
    raw=zlib.decompress(source.read_bytes());assert hashlib.sha256(raw).hexdigest()==hx
    h.update(raw);z+=len(raw)
    if out:out.write(raw)
   assert h.hexdigest()==v['sha'] and z==v['size']
   n+=1;tot+=z
  finally:
   if out:out.close()
 counts[group]={'verified':n,'bytes':tot};dump(done,counts[group])
final=B/(who+('-limited' if limited else '')+'-restored.json')
if not final.exists():dump(final,counts)
print(who,counts)
