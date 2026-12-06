import hashlib,json,os,sys,tempfile,stat
from pathlib import Path
w,d=map(Path,sys.argv[1:3])
proof=json.loads((d/'verification-trial.public.json').read_text())
assert proof['independentNativeReplay'] and proof['bothSeatsAudited'] and proof['previousDraws']==424
assert proof['action']=='blast_template_attack' and proof['seed']==2101 and proof['postRevision']==425
checks=json.loads((d/'cache-boundaries.public.json').read_text())
assert checks['illegalModelStillRejected'] and checks['forgedDomainWithValidIdRejected'] and checks['changedBoardWithOldDomainRejected']
menu=json.loads((d/'menu-trial.public.json').read_text())
assert menu['cartesian']==65 and menu['queried']==menu['accepted']==13 and menu['featuresDiffer']==13
assert menu['timing']['observedCache']['reused']>0
mapping=[('scripts/support/starcraft-ppo-v31-host-v1.mjs','host'),('packages/ppo/knowledge-features-v2.mjs','features'),('packages/product-composition/official-blast-template-attack-runtime-v1.mjs','attack')]
inputs=[]
for rel,base in mapping:
 target=w/rel
 before=(d/(base+'-before.mjs')).read_bytes()
 after=(d/(base+'-trial.mjs')).read_bytes()
 assert target.read_bytes()==before
 assert hashlib.sha256(after).hexdigest()==proof['sourceHashes'][rel]
 inputs.append((target,before,after))
for target,before,after in inputs:
 with tempfile.NamedTemporaryFile(dir=target.parent,delete=False) as out:
  out.write(after);out.flush();os.fsync(out.fileno());os.fchmod(out.fileno(),stat.S_IMODE(target.stat().st_mode));tmp=out.name
 assert target.read_bytes()==before
 os.replace(tmp,target)
 assert target.read_bytes()==after
