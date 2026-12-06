import hashlib,json,os,sys,tempfile,stat
from pathlib import Path
w,d=map(Path,sys.argv[1:3])
proof=json.loads((d/'verification-trial.public.json').read_text())
assert proof['independentNativeReplay'] and proof['bothSeatsAudited'] and proof['previousDraws']==425
assert proof['action']=='choose_blast_template_casualties' and proof['seed']==2101 and proof['postRevision']==426
assert proof['nativeMode']=='enumerated_hashes' and proof['optionCount']==6 and proof['casualtyCount']==2
assert proof['visibleOwnSelections'] and proof['invalidSelectionRejected'] and proof['removedSelectedModels']
mapping=[('packages/ppo/defender-casualty-v1.mjs','casualties')]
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
