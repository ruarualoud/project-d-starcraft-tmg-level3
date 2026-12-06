"""Build validated ciphertext parts only. Drive the fallback transfer from this private manifest."""
import hashlib
import json
import os
from pathlib import Path
import sys

os.umask(0o077)
work=Path(__file__).resolve().parents[1]
seal=json.loads((work/'sealed.public.json').read_bytes())
source=work/'envelope'/seal['name']
page=4*1024**2
size=source.stat().st_size
folder=work/'r27-fd35bb94-parts'
folder.mkdir(exist_ok=True)
rows=[]
full=hashlib.sha256()
with source.open('rb') as stream:
    for idx in range(1,(size+page-1)//page+1):
        part=stream.read(page)
        full.update(part)
        name=f'r27-fd35bb94-{idx:05}.part'
        path=(work/'operations/chunk-sample' if idx==1 else folder)/name
        digest=hashlib.sha256(part).hexdigest()
        if not path.exists():
            with path.open('xb') as out:
                out.write(part)
        with path.open('rb') as check:
            assert hashlib.file_digest(check,'sha256').hexdigest()==digest
        rows.append({'key':name if idx==1 else folder.name+'/'+name,'offset':(idx-1)*page,'length':len(part),'sha256':digest})
assert full.hexdigest()==seal['cipherSHA256']
manifest={'objectName':source.name,'cipherBytes':size,'cipherSHA256':full.hexdigest(),'partBytes':page,'parts':rows}
out=folder/'cipher-parts.json'
out.write_text(json.dumps(manifest,indent=2)+'\n')
print(len(rows),'parts',sum(r['length'] for r in rows),'bytes')
