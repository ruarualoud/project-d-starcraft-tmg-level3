from common import *
import time,sqlite3,ast,struct,fcntl,subprocess
rec=P/'build/starcraft-storage-migration/receipts/old-table-observer'
while not any(rec.glob(B.name+'-daybreak-cont-native-v*.json')):time.sleep(3)
for label in ['preparing','restart']:
 gate=B/(label+'-healthy-turn.ready')
 if not gate.exists():dump(gate,{'allocation':'local-journal-09','rate':4*2**20})
 subprocess.run(['python3','-B',str(B/'run-room.py'),label,'limited'],check=True)
 v=read(B/(label+'-chain.json'))
 path=rec/(B.name+'-'+label+'-branch-local.json')
 if not path.exists():dump(path,{'label':label,'revision':v.get('revision',v.get('rowRevision')),'stateHash':v.get('stateHash'),'priorPublicKeyVerified':label=='restart','chain':str(B/(label+'-chain.json')),'fileComparison':str(B/'external-comparison.json'),'separateFromOriginal':True})
slotpath=P/'build/starcraft-storage-migration/locks/healthy-read-window.lock'
def get(f):
 total=f.stat().st_size;buf=bytearray(total);view=memoryview(buf);i=0
 with f.open('rb',buffering=0) as fd:
  while i<total:
   n=min(total-i,262144);time.sleep(n/(4*2**20));actual=fd.readinto(view[i:i+n]);assert actual==n;i+=n
 return buf
script=A.parent/'audit_preserved.py';mod=ast.parse(script.read_text());ns={'struct':struct,'sqlite3':sqlite3};exec(compile(ast.Module([x for x in mod.body if isinstance(x,ast.FunctionDef) and x.name in ('roll','snapshot')],[]),str(script),'exec'),ns)
import re
out={}
for prefix,rd in [('original',B/'restored-old'/root/'rooms'/O),('restart',B/'restored-old'/root/'restarts/r0-official-zone-20261203/rooms'/R)]:
 for s in ['player1','player2']:
  one={};key=prefix+'-'+s
  for f in sorted((rd/s).glob('*.sqlite')):
   with slotpath.open('a') as slot:
    fcntl.flock(slot,fcntl.LOCK_EX);db=get(f);w=Path(str(f)+'-wal');wal=get(w) if w.exists() else bytearray()
   diag={};co=None
   try:
    co=ns['snapshot'](db,wal,diag)
    tables=[r[0] for r in co.execute("select name from sqlite_master where type='table'") if re.fullmatch('[A-Za-z_0-9]+',r[0])];one[f.name]={'integrity':[r[0] for r in co.execute('pragma quick_check(4)')],'rows':{t:co.execute('select count(*) from "'+t+'"').fetchone()[0] for t in tables},'walSnapshot':diag}
   except sqlite3.Error as e:one[f.name]={'error':str(e),'walSnapshot':diag}
   finally:
    if co:co.close()
   del db,wal
  out[key]=one
 z=rec/(B.name+'-'+prefix+'-seat-databases.json')
 if not z.exists():dump(z,{'branch':prefix,'checks':{k:v for k,v in out.items() if k.startswith(prefix+'-')},'recovery':'in memory with committed WAL, under local-journal-09'})
if not (B/'separate-seat-audit.json').exists():dump(B/'separate-seat-audit.json',out)
r={}
for c in ['original','restart']:
 v=read(B/(c+'-chain.json'));r[c]={k:v[k] for k in ['id','revision','bindingHash','stateHash','publicTransitions','ed25519Reverified']}
r['preparing']=read(B/'preparing-chain.json')
if not (B/'heads.json').exists():dump(B/'heads.json',r)
if not (B/'wave1-cross.json').exists():
 with slotpath.open('a') as sl:
  fcntl.flock(sl,fcntl.LOCK_EX);subprocess.run(['python3','-B',str(B/'wave1-cross.py'),'capped'],check=True)
print('approved local journal validation complete',flush=True)
