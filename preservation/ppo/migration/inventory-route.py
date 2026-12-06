"""Enumerate PPO-owned roots without dereferencing aliases or modifying source volumes."""
from collections import Counter,defaultdict
from datetime import datetime,timezone
from pathlib import Path
import gzip,json,os,stat
w=Path(__file__).resolve().parent;base=w.parent;project=w.parents[2]
e=Path('/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201')
roots={'lenovo-ppo':e/'starcraft-tmg-level3/build/ppo-v31','lenovo-cloud':e/'starcraft-tmg-level3/build/cloud-selfplay-20261205-pair01','lenovo-inputs':e/'inputs','lenovo-route-scripts':e/'scripts',
       'healthy-local-readback':project/'build/starcraft-ppo-readback-qV3EygBg','healthy-recovery':project/'build/starcraft-ppo-recovery-KQKQEoKx',
       'healthy-cloud':project/'build/starcraft-cloud-selfplay-20261205-pair01','local-spool-alias':project/'build/starcraft-ppo-local-spool','external-apfs-alias':project/'build/starcraft-ppo-external-apfs'}
counts=defaultdict(Counter);errors=[];links=[];os.umask(0o077)
with gzip.open(w/'route-files.jsonl.gz','wt',compresslevel=1) as out:
 for key,root in roots.items():
  if root.is_symlink():
   links.append({'root':key,'symlink':os.readlink(root),'resolves':root.exists()});continue
  def onerror(ex):errors.append({'root':key,'type':type(ex).__name__,'path':str(ex.filename)})
  for directory,dirs,files in os.walk(root,onerror=onerror,followlinks=False):
   parent=Path(directory);dirs[:]=[d for d in dirs if not d.startswith('._') and d not in ('.git','__pycache__','node_modules')]
   for part in list(dirs):
    p=parent/part
    if p.is_symlink():
     links.append({'root':key,'path':str(p.relative_to(root)),'symlink':os.readlink(p)});dirs.remove(part)
   for f in files:
    if f.startswith('._') or f=='.DS_Store':continue
    p=parent/f;rel=str(p.relative_to(root))
    try:
     s=p.lstat()
     if stat.S_ISLNK(s.st_mode):links.append({'root':key,'path':rel,'symlink':os.readlink(p)});continue
     if not stat.S_ISREG(s.st_mode):continue
     counts[key]['files']+=1;counts[key]['bytes']+=s.st_size
     out.write(json.dumps([key,rel,s.st_size,s.st_mtime_ns],ensure_ascii=False)+'\n')
    except OSError as ex:onerror(ex)
outp=w/'route-inventory.json'
outp.write_text(json.dumps(dict(at=datetime.now(timezone.utc).isoformat(),roots={k:str(p) for k,p in roots.items()},counts=counts,
  links=links,errors=errors,scope='PPO-owned roots only; no AppleDouble, dependencies, followed links or other build routes'),indent=2))
print({k:dict(v) for k,v in counts.items()},'errors',len(errors))
