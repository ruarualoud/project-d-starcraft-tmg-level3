import json
import pathlib
import subprocess
import sys

root = pathlib.Path(__file__).resolve().parent
order = [('Gate', 'mini'), ('Far', 'luna'), ('Gate', 'sol'), ('Far', 'mini'), ('Gate', 'luna'), ('Far', 'sol')]
assert json.loads((root / 'qualified.public.json').read_text())['ok']
for arm, model in order:
    cell = root / f'{arm}-{model}'
    result = cell / 'live/result.public.json'
    if (cell / 'dispatch.once').exists():
        if result.exists():
            saved = json.loads(result.read_text())
            if not saved.get('args'):
                sys.exit(f'Unanswered cell {arm} {model}; queue paused.')
            continue
        sys.exit(f'Review incomplete retained cell {arm} {model}.')
    print(f'Starting {arm} {model}', flush=True)
    with (cell / 'execution.log').open('a') as log:
        run = subprocess.run(['node', str(root / 'trial.mjs'), arm, model, 'live'], stdout=log, stderr=subprocess.STDOUT)
    if run.returncode or not result.exists():
        sys.exit(f'Inspect {arm} {model} log, no automatic retry.')
    out = json.loads(result.read_text())
    if not out.get('args'):
        sys.exit(f'Provider returned no plan in {arm} {model}; queue paused before next dispatch.')
    print(arm, model, out.get('boundary'), (out.get('args') or {}).get('deploymentDecision', {}).get('choice'), flush=True)
