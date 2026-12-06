from common import *
import time,io
from PIL import Image
label=sys.argv[1];limited=sys.argv[2]=='yes';dest=B/(label+'-images.json')
if dest.is_file():sys.exit(0)
f=W/reports[0]/'战报核对数据.json'
def loadbytes(p):
 size=p.stat().st_size;v=bytearray(size);off=0
 with p.open('rb',buffering=0) as src:
  while off<size:
   n=min(size-off,262144)
   if limited:time.sleep(n/(4*2**20))
   got=src.readinto(memoryview(v)[off:off+n]);assert n==got;off+=n
 return v
j=0 if label.startswith('daelaam') else 1
family=sources if label.endswith('source') else forks;room=I/family[j]
game=json.loads(loadbytes(f))['battles']['Daelaam' if j==0 else 'Daybreak']
v={}
for a in game['actions']:
 if Path(a['dir'])!=room:continue
 p=W/family[j]/a['screenshot'];h=loadbytes(p)
 with Image.open(io.BytesIO(h)) as im:im.verify()
 st=p.stat();v[str(p.relative_to(W))]={'sha256':hashlib.sha256(h).hexdigest(),'bytes':len(h),'ino':st.st_ino,'mtime':st.st_mtime_ns}
assert len(v)==(game['prefixThrough'] if label.endswith('source') else len(game['actions'])-game['prefixThrough'])
dump(dest,v);print(label,'verified images',len(v))
