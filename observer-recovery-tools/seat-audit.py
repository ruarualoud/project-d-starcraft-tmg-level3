from common import *
import sqlite3,subprocess
if (B/'local-tail-scheduled.json').exists():print('seat checks reserved for capped single-room window');sys.exit(0)
base=B/'old-evidence'
suff={'original':'/rooms/'+O,'restart':'/restarts/r0-official-zone-20261203/rooms/'+R}
comp=read(B/'external-comparison.json');r={};seats={}
for case,prefix in suff.items():
 folder=B/'restored-old'/(root+prefix)
 for sub in ['player1','player2']:
  g=case+'-'+sub;out={}
  for v in read(base/(g+'.manifest.json')):
   f=folder/sub/Path(v['path']).name
   if not f.name.endswith('.sqlite'):continue
   # Read an isolated clone with any retained WAL so snapshots stay immutable.
   import ctypes
   folder2=B/'seat-inspection'/g;folder2.mkdir(mode=0o700,parents=True,exist_ok=True);q=folder2/f.name
   for t in f.parent.glob(f.name+'*'):
    dst=folder2/t.name
    if dst.exists():continue
    if ctypes.CDLL(None,use_errno=True).clonefile(os.fsencode(t),os.fsencode(dst),0):raise OSError(ctypes.get_errno(),'ledger clone failed')
   co=sqlite3.connect(q.as_uri()+'?mode=ro',uri=True)
   try:
    import re
    tabs=[a[0] for a in co.execute("select name from sqlite_master where type='table'") if re.fullmatch('[A-Za-z0-9_]+',a[0])]
    out[f.name]={'integrity':[x[0] for x in co.execute('pragma quick_check(4)')],'rows':{t:co.execute('select count(*) from "'+t+'"').fetchone()[0] for t in tabs}}
   except sqlite3.Error as e:out[f.name]={'error':str(e)}
   finally:co.close()
  seats[g]=out
 p=B/(case+'-chain.json')
 if p.is_file():
  z=read(p);r[case]={k:z[k] for k in ['id','revision','bindingHash','stateHash','publicTransitions','ed25519Reverified']}
prep=B/'preparing-chain.json'
if prep.exists():r['preparing']=read(prep)
dump(B/'separate-seat-audit.json',seats);dump(B/'heads.json',r)
