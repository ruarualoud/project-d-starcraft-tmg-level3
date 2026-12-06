from common import *
import sqlite3,ctypes,fcntl,time,base64,subprocess,contextlib
who=sys.argv[1];run=sys.argv[2] if len(sys.argv)>2 else 'v4'
labels={'daelaam-source':sources[0],'daybreak-source':sources[1],'daelaam-cont':forks[0],'daybreak-cont':forks[1]}
rel=labels[who];d=W/rel;out=B/(who+'-native-'+run+'.json')
if out.exists():sys.exit(0)
lib=ctypes.CDLL(str(B/'rate-vfs.dylib'));assert lib.register_bounded_vfs()==0;lib.bounded_read_count.restype=ctypes.c_int64
slot=(P/'build/starcraft-storage-migration/locks/healthy-read-window.lock').open('a');fcntl.flock(slot,fcntl.LOCK_EX)
start=time.monotonic();other=0
def capped(f):
 global other
 v=bytearray()
 with f.open('rb',buffering=0) as src:
  while len(v)<f.stat().st_size:
   n=min(262144,f.stat().st_size-len(v));time.sleep(n/(4*2**20));b=src.read(n);assert len(b)==n;v.extend(b);other+=n
 return v
def db(d):
 wal=d/'room.sqlite-wal';assert not wal.exists() or wal.stat().st_size==0
 c=sqlite3.connect((d/'room.sqlite').as_uri()+'?mode=ro&immutable=1&vfs=old_table_capped_read',uri=True);c.row_factory=sqlite3.Row;c.execute('pragma mmap_size=0');return c
def initial(co):return dict(co.execute('select room_id,state_revision,initial_envelope_cipher from sc_rooms').fetchone())
with contextlib.closing(db(d)) as c:
 i=initial(c);id=i['room_id'];n=i['state_revision'];targets=[n]+([149] if who=='daelaam-source' else [])
 checkpoints={};priv=[]
 for t in targets:
  for op in ('<','<='):
   z=c.execute('select state_revision k,checkpoint_cipher c from sc_checkpoints where room_id=? and state_revision'+op+'? order by state_revision desc limit 1',(id,t)).fetchone()
   if z:checkpoints[op+str(t)]=dict(z)
 h=read(B/(who+'-chain.json'));lo=max(0,h['privateEvents']-(n-min(targets)+9)*12)
 priv=[dict(x) for x in c.execute('select sequence,payload_cipher from sc_private_journal where room_id=? and sequence>? order by sequence',(id,lo))]
 assert len(priv)==h['privateEvents']-lo
srow=None
if who.endswith('-cont'):
 with contextlib.closing(db(W/sources[0 if who.startswith('dael') else 1])) as c:srow=initial(c)
sr=P/'starcraft-tmg-level3';lk=read(sr/'content/official-development-tranche-s75-111-source-lock-v1.json')
members={x['sourceId']:base64.b64encode(capped(sr/x['cachePath'])).decode() for k in ('firestore','binaries','texts') for x in lk.get(k,{}).values()}
snap=json.loads(capped(d/'decision-pregame-snapshot.json'))
elapsed=time.monotonic()-start;physical=lib.bounded_read_count();slot.close()
payload={'i':i,'cp':checkpoints,'priv':priv,'source':srow,'lock':lk,'members':members,'pregame':snap}
t=B/(who+'-page-feed-'+run+'.json')
dump(t,{'round':run,'room':who,'sqliteBytesRead':physical,'otherRateLimitedBytes':other,'readSeconds':round(elapsed,3),'cap':4*2**20,'fullDatabaseCopy':False,'walBytes':0,'readOnlyImmutable':True,'nodeInputPrivateRecords':len(priv)})
with (B/(who+'-native-'+run+'.log')).open('x') as log:
 p=subprocess.Popen(['node','--disable-warning=ExperimentalWarning','--import',str(B/'trace-source.mjs'),str(B/'native-retry.mjs'),who,rel,run,'--feed'],text=True,stdin=subprocess.PIPE,stdout=log,stderr=log)
 try:json.dump(payload,p.stdin,separators=(',',':'))
 finally:p.stdin.close()
 p.wait()
if p.returncode or not out.is_file():raise RuntimeError('native process did not return receipt')
got=read(out);rr=P/'build/starcraft-storage-migration/receipts/old-table-observer'/(B.name+'-'+who+'-native-'+run+'.json');dump(rr,{'label':who,'freshBusinessReplay':got['ok'],'checkpointReads':read(t),'nativeResult':str(out),'observedReason':got.get('error'),'checks':got['checks']});print(who,got['ok'],got.get('error'),flush=True)
