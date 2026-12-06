from pathlib import Path as P
import json,subprocess,os,sys,time
from importlib.machinery import SourceFileLoader
u=SourceFileLoader('snapshot',str(P(__file__).resolve().with_name('github-snapshots.py'))).load_module()
allowed_roots=[u.repo/'.worktrees',u.root/'build/wave4-offline-resume-20261204']
inventory=[]; publish=[]
for para in u.git('worktree','list','--porcelain').decode().strip().split('\n\n'):
 lines=para.splitlines(); path=P(lines[0].removeprefix('worktree ')); base=next((z.split()[1] for z in lines if z.startswith('HEAD ')),None)
 if path in (u.repo,u.active):continue
 if not any(path.is_relative_to(d) for d in allowed_roots):continue
 row={'worktree':str(path),'head':base}
 if not path.is_dir():row['state']='registered but missing';inventory.append(row);continue
 try:
  label='wt-'+path.name.lower().replace('_','-');b,c,exc,mo,s,sm=u.working(path)
  row.update(head=b,eligibleWorkingChanges=len(c),unpublishedDataCandidates=len(exc),stagedChanges=len(s))
  if any(c.get(k)!=v for k,v in s.items()):u.snapshot(label+'-index',b,s,[],sm);publish.append(label+'-index')
  if c:u.snapshot(label,b,c,exc,mo);publish.append(label)
  row['state']='captured' if c else 'clean source'
 except Exception as e:row['state']='unverified '+type(e).__name__
 inventory.append(row)
 u.store(u.receipts/'other-worktree-inventory.json',inventory)
 if len(publish)>=5:
  q=subprocess.run([sys.executable,str(u.m/'staging/push-code.py'),*publish]);print('batch status',q.returncode,flush=True);publish=[]
if publish:subprocess.run([sys.executable,str(u.m/'staging/push-code.py'),*publish],check=True)
print('other worktrees audited',len(inventory),flush=True)
