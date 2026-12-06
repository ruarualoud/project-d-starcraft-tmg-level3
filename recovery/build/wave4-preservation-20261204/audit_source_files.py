from audit_preserved import *
import base64
rows=[json.loads(l) for l in (dest/'source.jsonl').read_text().splitlines()]
rows.extend(json.loads(l) for l in (dest/'core.jsonl').read_text().splitlines())
node="""import vm from 'node:vm';import fs from 'node:fs';let a=JSON.parse(fs.readFileSync(0));let r=[];for(let [p,s] of a){try{new vm.SourceTextModule(s,{identifier:p})}catch(e){r.push([p,e.message.slice(0,80)])}}console.log(JSON.stringify(r));"""
js={};bad=[];blobs=0;checked={}
for d in rows:
 b=bytes(restore(d));p=d['path'];extn=Path(p).suffix;blobs+=1
 try:
  if extn=='.mjs':js[p]=b.decode()
  elif extn=='.json':json.loads(b);checked['json']=checked.get('json',0)+1
  elif extn in ('.ts','.md','.mts','.tsx','.js','.sh','.log','.css','.html','.yml'):
   s=b.decode();assert '\0' not in s
  elif extn=='.png':assert b.startswith(b'\x89PNG\r\n\x1a\n')
  elif extn=='.webp':assert b[:4]==b'RIFF' and b[8:12]==b'WEBP'
 except Exception as e:bad.append([p,type(e).__name__])
r=sp.run(['node','--no-warnings','--experimental-vm-modules','--input-type=module','-e',node],input=json.dumps(list(js.items())),text=True,capture_output=True,check=True)
err=json.loads(r.stdout);print('files',blobs,len(js),len(err),len(bad));print([(Path(p).name,e) for p,e in (err+bad)[:14]])
(dest/'audit-source-types.json').write_text(json.dumps(dict(uniqueJS=len(js),otherParsed=checked,jsErrors=err,otherErrors=bad,entries=blobs),indent=1))
