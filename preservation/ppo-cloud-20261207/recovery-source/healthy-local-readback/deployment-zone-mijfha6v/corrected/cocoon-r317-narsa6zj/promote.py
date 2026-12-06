import hashlib,json,os,sys,tempfile,stat
from pathlib import Path
w,d=map(Path,sys.argv[1:3])
proof=json.loads((d/'verification-trial.public.json').read_text())
assert proof['independentNativeReplay'] and proof['bothSeatsAudited'] and proof['previousDraws']==317 and 1 in proof['respawnCounts']
mapping=[('scripts/support/starcraft-ppo-spatial-candidates-v4.mjs','spatial'),('packages/ppo/knowledge-features-v2.mjs','features')]
inputs=[]
for rel,base in mapping:
 target=w/rel
 before=(d/(base+'-before.mjs')).read_bytes()
 after=(d/(base+'-trial.mjs')).read_bytes()
 assert target.read_bytes()==before
 assert hashlib.sha256(after).hexdigest()==proof['sourceHashes'][target.as_uri()]
 inputs.append((target,before,after))
for target,before,after in inputs:
 with tempfile.NamedTemporaryFile(dir=target.parent,delete=False) as out:
  out.write(after);out.flush();os.fsync(out.fileno());os.fchmod(out.fileno(),stat.S_IMODE(target.stat().st_mode));tmp=out.name
 assert target.read_bytes()==before
 os.replace(tmp,target)
 assert target.read_bytes()==after
