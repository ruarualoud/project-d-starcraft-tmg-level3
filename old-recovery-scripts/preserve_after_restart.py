from pathlib import Path
import os,sys,json,collections,hashlib,subprocess as sp,stat
pj=Path('/Users/rualoud/Downloads/codex_project/project-d')
ext=Path('/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201')
src=ext/'starcraft-tmg-level3'
co=ext/'reserve-window-integration'
out=pj/'build/wave4-preservation-20261204'
tr=src/'build/wave4-hosted-agent/stukov-taldarim-dual-authored'
purchase=tr/'roster-trials/purchase-library-20261202-01'

import gzip, zlib, shutil, tempfile, time
dest=out/'after-restart';dest.mkdir(mode=0o700,exist_ok=True)
store=dest/'chunks';store.mkdir(mode=0o700,exist_ok=True)
base='ea0e75fe872e8b5a7613dc2b0a6e74ee1ebc6fd2'
git=['git','--git-dir='+str(pj/'starcraft-tmg-level3/.git')]
def free():return shutil.disk_usage(dest).free
def rows(p):
 with os.scandir(p) as s:
  return [Path(e.path) for e in s if not e.name.startswith('._')]
def tree(p):
 for d,ds,fs in os.walk(p,onerror=lambda e: errors.append(dict(path=e.filename,error=str(e)))):
  ds[:]=[x for x in ds if not x.startswith('._')]
  for name in fs:
   if not name.startswith('._'):yield Path(d)/name
errors=[]
class Space(Exception):pass
def savetofile(p,kind,log,baseline=None):
 if not stat.S_ISREG(p.lstat().st_mode):return
 st=p.stat();hh=hashlib.sha256();blobs=[]
 with p.open('rb') as f:
  while chunk:=f.read(1024*1024):
   hh.update(chunk);h=hashlib.sha256(chunk).hexdigest();part=store/h[:2]/h[2:]
   if not part.exists():
    if free()<170*1024*1024:raise Space('destination space floor reached')
    compressed=zlib.compress(chunk,4);part.parent.mkdir(mode=0o700,exist_ok=True)
    fd,tm=tempfile.mkstemp(dir=part.parent,prefix='.pending-')
    with os.fdopen(fd,'wb') as fp:fp.write(compressed)
    os.replace(tm,part)
   blobs.append(h)
 if (st.st_size,st.st_mtime_ns)!=(p.stat().st_size,p.stat().st_mtime_ns):raise IOError('source changed while copying')
 log.write(json.dumps(dict(path=str(p.relative_to(ext)),kind=kind,sha=hh.hexdigest(),size=st.st_size,chunks=blobs,mtime=st.st_mtime_ns,baseline=baseline))+'\n');log.flush()
def runlist(items,lane):
 seen=set()
 with (dest/(lane+'.jsonl')).open('x') as log:
  for p,k in items:
   if p in seen:continue
   seen.add(p)
   try:savetofile(p,k,log)
   except Space:print('capacity',lane,len(seen),flush=True);break
   except OSError as e:errors.append(dict(path=str(p),error=str(e)))
 (dest/(lane+'-errors.json')).write_text(json.dumps(errors))
 print(lane,len(seen),len(errors),flush=True)

def rooms():
 main=[tr/'restarts/r0-official-zone-20261203',purchase/'rematches/reserve-window-stage1-20261204-01',tr,purchase/'rematches/movement-fixes-stage1-20261203-01',purchase,purchase/'rematches/opening-deployment-20261202-01']
 current=[]
 for folder in main:
  rooms=[p for p in rows(folder/'rooms') if '.preparing-' not in p.name and p.is_dir()]
  for room in rooms:current.append((folder,room))
 for folder,room in current:
  files=rows(room)
  for p in files:
   if p.is_file() and not p.name.startswith('room.sqlite'):yield p,'room-meta'
  for key in ('launch.public.json','progress.public.json','watch/progress.public.json','watch/reason-rechecks.public.json','watch/screenshots.public.json','watch/opening-verification.public.json'):
   p=folder/key
   if p.is_file():yield p,'checkpoint'
 for folder,room in current:
  for p in sorted(room.glob('room.sqlite*')):yield p,'authority'
 for folder,room in current:
  for p in tree(room):yield p,'seat-ledger'
 for folder,room in current:
  for p in tree(folder/'watch'):
   if p.name.endswith(('.json','.jsonl','.sqlite','.gz','-wal','.mjs','.jpg','.png')):yield p,'watch'
def source():
 ls=sp.check_output(git+['ls-tree','-rz','-r',base]);entries={os.fsdecode(p.split(b'\t',1)[1]):p.split(b'\t',1)[0].split()[-1].decode() for p in ls.split(b'\0') if p}
 paths=set()
 for p in rows(src):
  if p.name in ['build','.git','node_modules','.worktrees']:continue
  for f in (tree(p) if p.is_dir() else [p]):
   if f.is_symlink():continue
   rel=str(f.relative_to(src));paths.add(rel)
   try:
    old=entries.get(rel)
    if old and hashlib.sha1(b'blob '+str(f.stat().st_size).encode()+b'\0'+f.read_bytes()).hexdigest()==old:continue
    yield f,'modified' if old else 'untracked'
   except OSError as e:errors.append(dict(path=str(f),error=str(e)))
 (dest/'original-tree-inventory.json').write_text(json.dumps(dict(unseenTracked=sorted(set(entries)-paths),seen=len(paths),baseline=base),indent=1))
 for f in rows(ext):
  if f.is_file():yield f,'configuration'
 if (ext/'scripts').is_dir():
  for f in tree(ext/'scripts'):yield f,'external-script'
 if co.is_dir():
  for f in tree(co): 
   if not f.is_symlink():yield f,'isolated-worktree'
def critical():
 for n in ['live-flash-decision-port-v1','reserve-window-comparison-v1','deployment-comparison-v1','turn-plan-runtime-v1','planning-action-selection-v1','movement-opportunity-v1']:
  yield src/'packages/online-agent-session'/(n+'.mjs'),'key-source'
 for n in ['packages/skill-production/common.mjs','packages/client-domain/viewer-projection-v3.mjs','scripts/verify-wave4-opening-deployment-comparison.mjs','.git']: yield src/n,'key-source'
if __name__=='__main__':
 lane=sys.argv[1]; runlist({'rooms':rooms,'source':source,'core':critical}[lane](),lane)
