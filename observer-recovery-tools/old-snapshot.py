from common import *
import ctypes,collections
os.umask(0o077)
base=B/'old-evidence';base.mkdir(mode=0o700)
cl=ctypes.CDLL(None,use_errno=True).clonefile
groups=collections.defaultdict(dict); copied=set();oldbase=root+'/'
for lane in ['source','core','primary-seats','other-seat-dbs','L-experiment','rooms','context','remainder','auxiliary']:
 for l in (A/(lane+'.jsonl')).open():
  v=json.loads(l);n=v['path']
  if not n.startswith(oldbase):continue
  rel=n[len(oldbase):];sp=rel.split('/')
  if sp[0] in ('roster-trials','workspace'):continue
  if sp[:2]==['rooms',O]:
   g='original-'+(sp[2] if sp[2] in ('player1','player2') else 'authority')
  elif sp[0]=='rooms':g='preparing'
  elif sp[0]=='restarts':
   if sp[1]!='r0-official-zone-20261203':continue
   if 'rooms' in sp and R in sp:
    j=sp.index(R)+1;g='restart-'+(sp[j] if sp[j] in ('player1','player2') else 'authority')
   else:g='restart-observer-context'
  elif sp[0]=='reference-laboratory':g='laboratory'
  elif sp[0]=='watch' and 'official-deployment-audit' in sp:g='original-legality'
  else:g='original-observer-frozen'
  if n in groups[g] and groups[g][n]['sha']!=v['sha']:raise ValueError('conflict')
  groups[g][n]=v
for g,ds in sorted(groups.items()):
 for v in ds.values():
  for h in v['chunks']:
   if h in copied:continue
   src=A/'chunks'/h[:2]/h[2:]; dst=base/'chunks'/h[:2]/h[2:];dst.parent.mkdir(parents=True,exist_ok=True)
   if cl(os.fsencode(src),os.fsencode(dst),0)!=0:raise OSError(ctypes.get_errno(),'chunk snapshot failed')
   copied.add(h)
 dump(base/(g+'.manifest.json'),list(ds.values()))
dump(base/'groups.json',{g:{'files':len(v),'bytes':sum(x['size'] for x in v.values())} for g,v in groups.items()})
print('groups',len(groups),'chunks',len(copied))
