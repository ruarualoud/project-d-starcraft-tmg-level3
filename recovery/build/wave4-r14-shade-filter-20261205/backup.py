import os,sqlite3,zlib,json,pathlib,shutil,hashlib,gzip
from contextlib import closing
base=pathlib.Path("/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/cost-reviewed-stage1-20261204-01/rooms/authored-6566d3efeddae8554fd77568557bb0e7b629223c")
out=pathlib.Path("/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r14-shade-filter-20261205",'recovery');out.mkdir(mode=0o700,exist_ok=True)
os.umask(0o077)
def dig(b):return hashlib.sha256(b).hexdigest()
records=[]
def save(name,data,kind,extra=None):
 data=bytes(data);packed=gzip.compress(data,compresslevel=2,mtime=0)
 f=out/(name+'.gz');f.parent.mkdir(exist_ok=True,mode=0o700)
 if shutil.disk_usage(out).free<len(packed)+80*1024**2:raise RuntimeError('insufficient headroom for verified internal copy '+name)
 with f.open('xb') as stream:
  stream.write(packed);stream.flush();os.fsync(stream.fileno())
 assert dig(gzip.decompress(f.read_bytes()))==dig(data)
 records.append(dict(file=name,kind=kind,bytes=len(data),packed=len(packed),sha256=dig(data),**(extra or {})))
 print('verified',name,len(packed),flush=True)
def dbackup(rel):
 p=base/rel
 with closing(sqlite3.connect(p.as_uri()+'?mode=ro',uri=True)) as src,closing(sqlite3.connect(':memory:')) as m:
  src.backup(m);m.execute('pragma temp_store=memory');m.execute('vacuum')
  assert m.execute('pragma integrity_check').fetchall()==[('ok',)]
  data=m.serialize()
 save(rel,data,'sqlite-transactional-backup',{'integrity':'ok'})
for f in ['host.private.json','opening.public.json']:
 save(f,(base/f).read_bytes(),'original')
for f in ['hosted-seats.sqlite','hosted-decisions.sqlite','player1/live-decisions.sqlite','player1/provider-attempts.sqlite','player2/live-decisions.sqlite','player2/provider-attempts.sqlite']:
 dbackup(f)
for s in ['player1','player2']:
 for p in sorted((base/s).iterdir()):
  if p.is_file() and p.suffix=='.json' and not p.name.startswith('._'):save(s+'/'+p.name,p.read_bytes(),'original')
(out/'manifest.partial.json').write_text(json.dumps(records))
dbackup('room.sqlite')
(out/'manifest.json').write_text(json.dumps(records))
