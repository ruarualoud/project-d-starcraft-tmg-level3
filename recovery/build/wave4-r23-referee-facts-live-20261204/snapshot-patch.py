import subprocess,hashlib,json
from pathlib import Path
w=Path('../wave4-offline-resume-20261204/planner-checkpoint')
cmd=lambda args:subprocess.check_output(['git',*args],cwd=w)
base=cmd(['rev-parse','HEAD']).decode().strip()
assert base=='da91e89f10e802b5c3247ac3ac3e3600eabd425f'
paths=['packages/online-agent-session/referee-deployment-facts-v4.mjs','packages/online-agent-session/deployment-pair-submission-v2.mjs','scripts/verify-wave4-measured-deployment-selection.mjs','packages/online-agent-session/live-flash-decision-port-v1.mjs']
data=b''
for f in paths[:-1]:
 p=subprocess.run(['git','diff','--no-index','--','/dev/null',f],cwd=w,capture_output=True)
 assert p.returncode==1 and not p.stderr
 data+=p.stdout
data+=cmd(['diff',base,'--',paths[-1]])
patch=Path('deployment-facts.patch');patch.write_bytes(data)
cmd(['apply','--cached','--check',str(patch.resolve())]);cmd(['apply','--reverse','--check',str(patch.resolve())])
digest=lambda b:hashlib.sha256(b).hexdigest()
Path('patch.public.json').write_text(json.dumps({'base':base,'patchSha256':digest(data),'files':{f:digest((w/f).read_bytes()) for f in paths}},indent=2)+'\n')
