import json
from pathlib import Path

root = Path(__file__).resolve().parent
for file in sorted(root.glob('*-*/live/result.public.json')):
    r = json.loads(file.read_text())
    attempt = next(iter(r['attempts']), {})
    print(file.parents[1].name, r.get('serverModel'), r.get('boundary'), round(r['decideMs']/1000,2), r.get('stop'), r.get('providerEvidence'), [attempt.get(k) for k in ['reported_input_units','reported_output_units','dispatched_at','settled_at']])
    args = r.get('args') or {}
    decision = args.get('deploymentDecision', {})
    print('decision', {k:v for k,v in decision.items() if k!='reflection'},'reflection',decision.get('reflection'))
    print('plan:',json.dumps(args.get('plan'),ensure_ascii=False))
    print('formation:', args.get('formationPurpose'), args.get('formationSearchRequested'), 'pinned:', (r.get('cold') or {}).get('pinned'))
