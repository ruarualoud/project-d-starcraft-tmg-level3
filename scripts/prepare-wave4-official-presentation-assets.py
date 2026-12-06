from pathlib import Path
import json, hashlib, subprocess
root=Path(__file__).resolve().parent.parent
folder=root/'assets/client/battlefield/wave4'
manifest=json.loads((folder/'source-manifest.public.json').read_text())
out=folder/'units';out.mkdir(exist_ok=True)
def sips(*args):
 subprocess.run(['sips',*map(str,args)],check=True,capture_output=True)
for row in manifest['items']:
 source=folder/'source'/row['file']
 assert hashlib.sha256(source.read_bytes()).hexdigest()==row['sourceSha256']
 x0,y0,x1,y1=row['crop'];w=x1-x0;h=y1-y0
 assert w>0 and h>0 and x0>=0 and y0>=0
 destination=out/(row['key']+'.png')
 sips('-s','format','png','--cropToHeightWidth',h,w,'--cropOffset',y0,x0,source,'--out',destination)
 sips('--padToHeightWidth',max(w,h),max(w,h),'--padColor','FFFFFF',destination,'--out',destination)
 sips('--resampleHeightWidth',512,512,destination,'--out',destination)
 row['portraitPath']='/assets/client/battlefield/wave4/units/'+row['key']+'.png'
 row['portraitSha256']=hashlib.sha256(destination.read_bytes()).hexdigest()
 row['transform']='rectangular crop and aspect-preserving padding only; no generated content'
(folder/'portrait-manifest.public.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'portraits':len(manifest['items']),'rulesAuthority':False,'providerCalls':0}))
