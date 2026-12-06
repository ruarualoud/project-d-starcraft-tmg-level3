from pathlib import Path
import os, tarfile, hashlib, json, shutil, time
os.umask(0o077)
root=Path("/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r14-live-volume-20261205/cost-reviewed-stage1-20261204-01")
out=Path(__file__).resolve().parent
assert os.stat(root).st_dev!=os.stat(out).st_dev
assert shutil.disk_usage(out).free>1400000000
archive=out/'signed-r27-room.tar.gz'
tmp=out/'signed-r27-room.tar.gz.in-progress'
assert not archive.exists() and not tmp.exists()
snapshot=out.parent/'snapshots'/"2c3b3671dccedf96e38c9a9aa5869c2b880b7f34"
manifest=json.loads((snapshot/'manifest.json').read_bytes())['files']
def sha(file):
 with file.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
for name,digest in manifest.items():
 assert sha(snapshot/name)==digest,name
for name in ["packages/online-agent-session/deployment-comparison-v1.mjs","packages/online-agent-session/deployment-fire-direction-v1.mjs"]:
 assert sha(Path("/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/r3-movement-choice-repair-20261204/source")/name)==manifest[name],name
items={}
with tarfile.open(tmp,'w:gz',compresslevel=1,dereference=False) as tar:
 for file in sorted(root.rglob('*')):
  name=str(file.relative_to(root))
  tar.add(file,arcname=name,recursive=False)
  if file.is_symlink(): items[name]={'link':os.readlink(file)}
  elif file.is_file(): items[name]={'sha256':sha(file),'size':file.stat().st_size}
seen=set()
with tarfile.open(tmp,'r|gz') as tar:
 for member in tar:
  if member.isdir():continue
  name=member.name
  assert name in items and name not in seen,name
  if member.issym(): assert member.linkname==items[name]['link']
  else:
   assert member.isfile(),(name,member.type)
   assert member.size==items[name]['size'] and hashlib.file_digest(tar.extractfile(member),'sha256').hexdigest()==items[name]['sha256'],name
  seen.add(name)
assert len(seen)==len(items)
with tmp.open('rb') as f: os.fsync(f.fileno())
tmp.rename(archive)
(out/'files.sha256.private.json').write_text(json.dumps(items))
proof={'name':archive.name,'bytes':archive.stat().st_size,'sha256':sha(archive),'verifiedFilesAndLinks':len(seen),'sourceBytes':sum(i.get('size',0) for i in items.values()),'runtimeFilesVerified':len(manifest),'roomCheckpoint':'r27','attested':time.strftime('%Y-%m-%dT%H:%M:%S%z')}
with (out/'verified-backup.json').open('w') as f: json.dump(proof,f,indent=2);f.flush();os.fsync(f.fileno())
print(json.dumps(proof),flush=True)
