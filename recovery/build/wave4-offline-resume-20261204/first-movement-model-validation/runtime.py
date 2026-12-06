from pathlib import Path
import shutil,os,sys,json,hashlib,struct,sqlite3
e=Path(__file__).resolve().parent
root=e.parent/'code'; pub=e.parent/'planner-checkpoint'; fr=e/'frozen'
ext=Path(sys.argv[1]); srcdir='build/wave4-stukov-taldarim-skills-v31'
for folder in ['general','stukov','tal-darim','skill-diffs/stukov-to-tal','skill-diffs/tal-to-stukov']:
 for name in ['skill.public.json','model-review.public.json' if '/' in folder else 'qualification.public.json']:
  p=Path(srcdir)/folder/name;dest=fr/p;dest.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
  if not dest.exists():shutil.copyfile(ext/p,dest)
for path in (e.parent/'planner-checkpoint-paths.txt').read_text().splitlines():
 path=path.removeprefix('starcraft-tmg-level3/');p=root/path;pubp=pub/path
 if p.is_file() and pubp.is_file():assert p.read_bytes()==pubp.read_bytes(),path
for folder in ['content','assets','docs','vendor','coordination','evidence','package.json']:
 dest=fr/folder
 if dest.exists() or dest.is_symlink():continue
 if folder=='content':
  dest.mkdir()
  for src in [root/folder,pub/folder]:
   for file in src.rglob('*'):
    target=dest/file.relative_to(src)
    if file.is_file() and not target.exists():
     target.parent.mkdir(parents=True,exist_ok=True);os.link(file,target)
 else:
  if (pub/folder).exists():dest.symlink_to(pub/folder)
for folder in ['scripts','packages']:
 for src in (root/folder).rglob('*'):
  dest=fr/src.relative_to(root)
  if src.is_file() and not dest.exists():
   dest.parent.mkdir(exist_ok=True,parents=True);os.link(src,dest)
s=(e/'old-loader.mjs').read_text(); start=s.index('const frozen=');end=s.index(';',start)
s=s[:start]+'const frozen='+json.dumps(str(fr))+',source='+json.dumps(str(root))+s[end:];(e/'loader.mjs').write_text(s)
p=e/'original/room.sqlite'; w=p.with_name('room.sqlite-wal')
with p.open('rb') as f:f.seek(16); page=int.from_bytes(f.read(2),'big')
with w.open('rb') as f:
 f.seek(32); xx=0; marks=[]
 while (b:=f.read(24)):
  if len(b)!=24:break
  xx+=1
  if b[4:8]!=bytes(4):marks.append(xx)
  f.seek(page,1)
print('wal',page,xx,marks[:65],flush=True)
with sqlite3.connect('file:'+str(p)+'?mode=ro&immutable=1',uri=True) as db:
 print('base',db.execute('select state_revision,room_revision from sc_rooms').fetchall())
