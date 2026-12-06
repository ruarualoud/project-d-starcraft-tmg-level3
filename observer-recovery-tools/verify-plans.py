from common import *
import zlib
seats=read(B/'restored-old'/root/'rooms'/O/'opening.public.json')['identity']['seats'];rows=read(B/'additional-evidence/original-workspace.manifest.json');out={}
for s,v in seats.items():
 f,=[r for r in rows if v['workflowId'] in r['path'] and r['path'].endswith('/acceptance.json.published/snapshot.json')]
 raw=b''.join(zlib.decompress((B/'old-evidence/chunks'/h[:2]/h[2:]).read_bytes()) for h in f['chunks']); assert hashlib.sha256(raw).hexdigest()==f['sha']
 q=B/'accepted-original'/s/'snapshot.json';q.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
 if not q.exists():
  with q.open('xb') as dest:dest.write(raw)
 assert hashfile(q)==f['sha'];doc=json.loads(raw);assert doc['workflowId']==v['workflowId'] and doc['draftRevision']==v['draftRevision']
 out[s]=dict(binding=v,originalFile=f['path'],archiveSha256=f['sha'],physicalRestore=str(q))
r=B/'accepted-original-bindings.json'
if not r.exists():dump(r,out)
