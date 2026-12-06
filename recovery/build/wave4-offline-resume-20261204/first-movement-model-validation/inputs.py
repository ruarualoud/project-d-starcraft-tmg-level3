from pathlib import Path
import os,sys,subprocess,re,shutil
e=Path(__file__).resolve().parent;ext=Path(sys.argv[1]); fr=e/'frozen'
for attempt in range(30):
 r=subprocess.run(['node','--disable-warning=ExperimentalWarning','--import','./loader.mjs','check-release.mjs'],cwd=e,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
 if not r.returncode:print(r.stdout,flush=True);break
 m=re.search(r"ENOENT: no such file or directory, open '([^']+)'",r.stdout)
 if not m:print(r.stdout[-2600:],flush=True);sys.exit(r.returncode)
 target=Path(m[1]); print('required',target,flush=True)
 target=target.resolve(); rel=target.relative_to(fr)
 assert rel.parts[0] in ('content','build','assets','evidence','docs','coordination')
 assert not target.exists()
 # The acquisition is scoped to each explicitly named release input.
 src=next((p for p in [Path(sys.argv[2])/rel,ext/rel] if p.is_file()),None)
 if not src:print('missing',rel,flush=True);sys.exit(1)
 target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(src,target);print('restored',rel,flush=True)
else:sys.exit('dependency resolution exhausted')
