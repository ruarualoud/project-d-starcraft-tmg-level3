import json
import pathlib
import subprocess
import sys
root=pathlib.Path(__file__).resolve().parent
def invoke(argv,log):
    with (root/log).open('a') as f:
        return subprocess.run(['node',*argv],cwd=root,stdout=f,stderr=subprocess.STDOUT).returncode
for a in ('Gate','Far'):
    if not (root/a/'proof.public.json').is_file():sys.exit('offline proof still missing')
    if not (root/f'{a}-luna/preflight/checked.json').is_file():
        if invoke(['trial.mjs',a,'luna','preflight'],a+'-preflight.log'):sys.exit('inspect local preflight '+a)
if not (root/'qualified.public.json').is_file():
    if invoke(['qualify.mjs'],'qualification.log'):sys.exit('inspect local qualification')
for arm in ('Gate','Far'):
    checks=json.loads((root/(arm+'-offline.public.json')).read_text())
    assert checks['newProviderCalls']==0 and checks['roomActions']==0
    rows={r['variant']:r for r in checks['items']}
    expected={'old-native','choose-sentry','choose-zealot'}
    if arm=='Gate':expected.update({'archived-native','future-other-attack'})
    assert {k for k,r in rows.items() if r['signed']}==expected
    assert len(rows)==(12 if arm=='Gate' else 6)
for a in ('Gate','Far'):
    p=root/f'{a}-luna'
    if (p/'dispatch.once').exists():
        if (p/'live/result.public.json').is_file() and json.loads((p/'live/result.public.json').read_text()).get('args'):continue
        sys.exit('unanswered attempted cell, queue paused')
    if invoke(['connectivity.mjs'],a+'-connectivity.log'):sys.exit('connectivity check paused queue before dispatch')
    print(a,'dispatch',flush=True)
    if invoke(['trial.mjs',a,'luna','live'],a+'-live.log'):sys.exit('inspect retained '+a+' ledger, no automatic replay')
    r=json.loads((p/'live/result.public.json').read_text())
    print(a,r.get('boundary'),(r.get('args') or {}).get('deploymentDecision',{}).get('choice'),flush=True)
    if not r.get('args'):sys.exit('no answer, paused before next request')
if invoke(['replay.mjs'],'cold.log'):sys.exit('inspect offline cold replay')
