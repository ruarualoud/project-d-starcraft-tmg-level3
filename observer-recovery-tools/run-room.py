from common import *
import time,sqlite3,subprocess,fcntl,ctypes,shutil,ast,struct,tempfile
os.umask(0o077)
label=sys.argv[1]; limited=len(sys.argv)>2 and sys.argv[2]=='limited'
if not limited and label in ('preparing','restart') and (B/'local-tail-scheduled.json').exists():print(label,'reserved for healthy-journal window');sys.exit(0)
dirs={'daelaam-source':W/sources[0],'daybreak-source':W/sources[1],'daelaam-cont':W/forks[0],'daybreak-cont':W/forks[1],'nov10-report2':W/previous[1],'original':B/'restored-old'/root/'rooms'/O,'restart':B/'restored-old'/root/'restarts/r0-official-zone-20261203/rooms'/R}
if limited and label!='original':
 # Wait for coordinator's PPO turn before claiming the healthy-disk slot.
 gate=B/(label+'-healthy-turn.ready')
 while not gate.exists():
  if (B/(label+'-native.json')).exists():print(label,'normal slot handled room');sys.exit(0)
  time.sleep(5)
 slot=(P/'build/starcraft-storage-migration/locks/healthy-read-window.lock').open('a');fcntl.flock(slot,fcntl.LOCK_EX)
d=next((B/'restored-old'/root/'rooms').glob('*.preparing-*')) if label=='preparing' else dirs[label]
mode='wave1' if label not in ('original','restart','preparing') else label
guard=(B/(label+'-verify.lock')).open('a');fcntl.flock(guard,fcntl.LOCK_EX)
if (B/(label+'-chain.json')).exists() and (mode!='wave1' or (B/(label+'-native.json')).exists()):print(label,'existing verified attempt reused');sys.exit(0)
dst=B/'db-work'/label;dst.mkdir(mode=0o700,parents=True,exist_ok=True)
args=['node','--disable-warning=ExperimentalWarning',str(B/'verify-room.mjs'),str(d),mode,label]
if not limited:
 for f in d.glob('room.sqlite*'):
  q=dst/f.name
  if not q.exists() and ctypes.CDLL(None,use_errno=True).clonefile(os.fsencode(f),os.fsencode(q),0):raise OSError(ctypes.get_errno(),'db clone')
 with (B/(label+'-verify.log')).open('a') as out:r=subprocess.run(args+[str(dst)],stdout=out,stderr=out)
else:
 assert shutil.disk_usage(B).free>300*2**20
 # Read the restored bytes once in 256 KiB slices. The in-memory connection never touches source WAL/SHM.
 if (B/(label+'-limited-feed.json')).exists():raise SystemExit('inspect previous feed before retry')
 quota=4*2**20
 def getfile(f):
  total=f.stat().st_size;b=bytearray(total);view=memoryview(b);pos=0
  with f.open('rb',buffering=0) as src:
   while pos<total:
    n=min(total-pos,262144);time.sleep(n/quota);k=src.readinto(view[pos:pos+n])
    if k!=n:raise OSError('short read')
    pos+=k
  return b
 db=getfile(d/'room.sqlite')
 walfile=d/'room.sqlite-wal';wal=getfile(walfile) if walfile.exists() else bytearray()
 # Exact existing WAL salt/checksum/commit verifier, loaded without its original script's filesystem side effects.
 script=A.parent/'audit_preserved.py'
 mod=ast.parse(script.read_text());ns={'struct':struct,'sqlite3':sqlite3};exec(compile(ast.Module([x for x in mod.body if isinstance(x,ast.FunctionDef) and x.name in ('roll','snapshot')],[]),str(script),'exec'),ns)
 storage={};co=ns['snapshot'](db,wal,storage);del db,wal
 co.row_factory=sqlite3.Row
 info=dict(co.execute('select room_id,state_revision,initial_envelope_cipher from sc_rooms').fetchone());rid=info['room_id']
 priv=[dict(x) for x in co.execute('select sequence,payload_cipher from sc_private_journal where room_id=? order by sequence',(rid,))]
 pub=[dict(x) for x in co.execute('select payload_json from sc_public_journal where room_id=? order by sequence',(rid,))]
 targets=[info['state_revision']]+([149] if label=='daelaam-source' else [])
 check={}
 for n in targets:
  c=co.execute('select state_revision,checkpoint_cipher from sc_checkpoints where room_id=? and state_revision<? order by state_revision desc limit 1',(rid,n)).fetchone()
  if c:check[str(n)]=dict(c)
 ag=co.execute('select aggregate_cipher from sc_rooms where room_id=?',(rid,)).fetchone()[0] if mode in ('original','restart') else None
 co.close()
 fixtures=None
 if mode=='wave1':
  import base64
  sr=P/'starcraft-tmg-level3'
  lock=read(sr/'content/official-development-tranche-s75-111-source-lock-v1.json')
  fixtures={'lock':lock,'members':{it['sourceId']:base64.b64encode(getfile(sr/it['cachePath'])).decode() for g in ['firestore','binaries','texts'] for it in lock.get(g,{}).values()}}
 with (B/(label+'-verify.log')).open('a') as out:
  child=subprocess.Popen(args+['--stream'],stdin=subprocess.PIPE,stdout=out,stderr=out,text=True)
  try:json.dump(dict(info=info,priv=priv,pub=pub,check=check,aggregate=ag,fixture=fixtures),child.stdin,separators=(',',':'))
  except BrokenPipeError:pass
  finally:child.stdin.close()
  child.wait();r=child
 dump(B/(label+'-limited-feed.json'),dict(room=rid,revision=info['state_revision'],rate=quota,snapshot=storage,exitCode=r.returncode))
print(label,r.returncode,flush=True)
