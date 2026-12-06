"""Read metadata on the internal volume. No symlinks or other volumes are traversed."""
import json, os, stat
from collections import Counter
from datetime import datetime
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
base=Path.cwd()
report=Path(__file__).resolve().parents[1]/'migration-inventory.public.json'
assert (report.parent/'restore-verified.public.json').is_file()
primary=Path('starcraft-tmg-level3')
main=[('主仓 '+x.name,x) for x in sorted(primary.iterdir())]
roots=main+[(str(x),x) for x in (Path('starcraft-android-shell'),Path('starcraft-tmg-local'),Path('.worktrees/wave4-v31-machine-f7'),Path('.worktrees/wave4-web'))]
for x in sorted(Path('build').iterdir()):
 if x.name.startswith(('wave4-', 'starcraft-')):
  roots.append((('本次演练 ' if x.name in ('starcraft-r27-oss-restore-20261206','starcraft-oss-pilot-20261206') else '本机运行资料 ')+x.name,x))
disk=os.stat(base).st_dev
def measure(item):
 name,root=item
 q=[root];n=Counter()
 while q:
  x=q.pop()
  try:
   s=x.lstat()
   if s.st_dev!=disk:n['mountsSkipped']+=1;continue
   if stat.S_ISLNK(s.st_mode):n['symlinksSkipped']+=1;continue
   if stat.S_ISDIR(s.st_mode):
    with os.scandir(x) as ls:q.extend(Path(f.path) for f in ls)
   elif stat.S_ISREG(s.st_mode):
    n['files']+=1;n['logicalBytes']+=s.st_size
   else:n['specialSkipped']+=1
  except OSError:n['errors']+=1
 return dict(group=name,root=str(root),**dict(n))
with ThreadPoolExecutor(max_workers=4) as pool: rows=list(pool.map(measure,roots))
totals=Counter()
for row in rows:
 for k in ('files','logicalBytes','errors','symlinksSkipped','mountsSkipped'):totals[k]+=row.get(k,0)
drill=sum(r.get('logicalBytes',0) for r in rows if r['group'].startswith('本次演练 '))
content={'asOf':datetime.now().astimezone().isoformat(timespec='seconds'),'method':'Logical regular-file bytes per path, internal volume only. Does not follow symlinks or mounts, deduplicate hard links/APFS clones, or estimate compressed object size. Selected StarCraft paths only.','totals':dict(totals),'pilotAndDrillBytes':drill,'beforeDedupExcludingPilotAndDrill':totals['logicalBytes']-drill,'groups':rows}
report.write_text(json.dumps(content,ensure_ascii=False,indent=2)+'\n')
print('Totals',dict(totals),'drill',drill,'excluding drill',totals['logicalBytes']-drill)
for r in sorted(rows,key=lambda r:-r.get('logicalBytes',0))[:18]:print(r['group'],round(r.get('logicalBytes',0)/10**9,2),'GB')
