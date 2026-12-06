"""Export the agent changes as immutable Git blobs beside the frozen room source."""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
repo = root.parent / 'wave4-offline-resume-20261204' / 'planner-checkpoint'
commit = subprocess.check_output(['git', 'rev-parse', '--verify', sys.argv[1] + '^{commit}'], cwd=repo, text=True).strip()
assert re.fullmatch('[0-9a-f]{40}', commit)
baseline = '34f27864'
paths = subprocess.check_output(['git','diff','--name-only',baseline,commit,'--','packages/online-agent-session/'], cwd=repo, text=True).splitlines()
paths.extend('packages/online-agent-session/'+name+'.mjs' for name in ['live-flash-decision-port-v1','deployment-comparison-v1','planning-action-selection-v1','reserve-window-comparison-v1','turn-plan-runtime-v1'])
host_delta=subprocess.check_output(['git','diff','--name-only','7dc71e03',commit,'--','packages/secure-provider-runtime/'], cwd=repo,text=True).splitlines()
paths.extend(host_delta)
assert 'packages/secure-provider-runtime/deepseek-model-availability-port-v1.mjs' in paths
bundle = root / 'planner' / commit
files = {}
for rel in sorted(set(paths)):
    if not re.fullmatch(r'packages/(?:online-agent-session|secure-provider-runtime)/[a-z0-9.-]+\.mjs',rel): raise ValueError(rel)
    blob = subprocess.check_output(['git','show',commit+':'+rel], cwd=repo)
    dest=bundle/rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists():
        assert dest.read_bytes()==blob, rel
    else:
        with dest.open('xb') as handle: handle.write(blob)
    files[rel]=hashlib.sha256(blob).hexdigest()
manifest = json.dumps({'commit':commit,'files':files}, sort_keys=True, indent=2)+'\n'
out=bundle/'manifest.json'
if out.exists(): assert out.read_text()==manifest
else:
    with out.open('x') as dest: dest.write(manifest)
print(commit,len(files))
