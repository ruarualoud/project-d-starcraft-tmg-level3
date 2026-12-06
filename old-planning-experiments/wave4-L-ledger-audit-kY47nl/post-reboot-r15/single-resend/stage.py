import os, sys, re, hashlib, json, gzip, zlib
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from threading import Lock
R=Path(__file__).resolve().parent
W=Path("/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3")
J=Path("/Users/rualoud/Downloads/codex_project/project-d")
LAB=W/"build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203/watch/decision-review-repair-20261203/opponent-impact/paired-planner/l-defence-followup-v1"
RT=R/'runtime'
IN=J/'starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration'
OBS=J/'starcraft-tmg-level3/build/wave4-room-observer-export'
idx=json.loads(next(x for x in (LAB/'local-release').glob('native-implementation-*.public.json') if not x.name.startswith('.')).read_bytes())
ad=json.loads((LAB/'local-release/admission.public.json').read_bytes())
files={x['file']:x['sha256'] for x in idx['files']}
files.update({k:v for k,v in ad['admission']['implementation'].items() if k!='nativeCodeTree'})
h=lambda b:hashlib.sha256(b).hexdigest()
def copy(name):
 out=RT/name
 sig=files.get(name)
 if out.is_file():
  b=out.read_bytes()
  if sig: assert h(b)==sig,name
  return b
 for src in ([IN,OBS,W,J/'starcraft-tmg-level3'] if sig else [W,IN,OBS]):
  try: b=(src/name).read_bytes()
  except OSError: continue
  if sig and sig!=h(b):continue
  if name.endswith(('.mjs','.js')) and (b'\x00' in b or b.lstrip().startswith((b'{"schemaVersion":',b'{"status":'))):continue
  out.parent.mkdir(parents=True,exist_ok=True)
  out.write_bytes(b)
  return b
 raise RuntimeError(name)
pool=ThreadPoolExecutor(max_workers=12)
list(pool.map(copy,files))
extra=list(sys.argv[1:]) or ['scripts/support/wave4-dual-authored-simulation-release.mjs','packages/online-agent-session/live-opponent-provider-stack-v1.mjs','packages/online-agent-session/scene-query-service-v1.mjs','packages/room-runtime/in-memory-room-v1.mjs','packages/online-agent-session/live-flash-decision-port-v1.mjs','scripts/support/wave4-original-openai-worker.mjs','scripts/support/wave4-development-keychain.mjs','packages/online-agent-session/player-spatial-observation-v1.mjs','packages/online-agent-session/sqlite-live-decision-store-v1.mjs','packages/room-store/room-store-v1.mjs','packages/authoritative-engine/transition-v1.mjs','packages/secure-provider-runtime/provider-egress-worker-child-v1.mjs','packages/online-agent-session/decision-change-review-v1.mjs']
seen=set()
dep=re.compile(r'''(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|new URL\(\s*)["'](\.\.?/[^"'\n]+?\.(?:mjs|js|cjs|json))["']''')
while extra:
 group=sorted(set(extra)-seen);extra=[]
 seen.update(group)
 for n,body in zip(group,pool.map(copy,group)):
  if n.endswith('.json'): continue
  for rel in dep.findall(body.decode()):
   sub=os.path.normpath(os.path.join(os.path.dirname(n),rel))
   if not sub.startswith('../'):extra.append(sub)
print('Frozen files:',len(files),'active dependency closure:',len(seen),flush=True)
