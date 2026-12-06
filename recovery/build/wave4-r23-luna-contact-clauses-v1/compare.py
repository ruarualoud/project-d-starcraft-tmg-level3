import json
from pathlib import Path
from datetime import datetime
root=Path(__file__).resolve().parent
baseline=root.parent/'wave4-r23-luna-directed-goal-pair-v1'
def read(p):
    return json.loads(p.read_text())
def summary(directory,arm):
    live=read(directory/f'{arm}-luna/live/result.public.json')
    checks=read(directory/f'{arm}-luna/preflight/checked.json')
    assert live['room']['revision']==29 and live['room']['hold'] and live['roomActions']==0
    assert len(live['attempts'])==1
    attempt=live['attempts'][0]
    args=live.get('args') or {}
    decision=args.get('deploymentDecision',{})
    chosen=next((r for r in checks['placements'] if r['placement']==decision.get('choice')),None)
    receipt=live.get('boundary') or {}
    report=dict(selected=chosen['unit'] if chosen else None,choice=decision.get('choice'),decision=decision,
        goal=args.get('plan',{}).get('currentGoal'),formationPurpose=args.get('formationTacticalPurpose'),
        status=attempt['status'],signed=receipt.get('accepted'),issue=receipt.get('issue'),stop=live['stop'],
        providerSeconds=(datetime.fromisoformat(attempt['settled_at'])-datetime.fromisoformat(attempt['dispatched_at'])).total_seconds(),
        firstVerdictSeconds=receipt['elapsedMs']/1000 if receipt.get('elapsedMs') is not None else None,
        endToEndSeconds=round(live['decideMs']/1000,3),usageKnown=bool(attempt['usage_known']),inputTokens=attempt['reported_input_units'],
        outputTokens=attempt['reported_output_units'],reportedModel=live.get('serverModel'),outputHash=live['outputHash'],cold=live.get('cold'),assessment=args.get('assessment'),assumptions=(args.get('plan') or {}).get('assumptions'),revisionReason=(args.get('plan') or {}).get('revisionReason'))
    if directory==root and report['signed'] and chosen:
        persisted=live['cold']['placementTradeoff']
        assert all(persisted[key]==decision[key] for key in ('choice','byPlacement'))
        assert persisted['certifiedContact']==checks['certifiedContact']
        assert decision['contactAssessment']=={checks['certifiedContact']['factRef']:persisted['contactWeight']}
    return report
out={}
for arm in ['Gate','Far']:
    old,new=[summary(d,arm) for d in [baseline,root]]
    times=['providerSeconds','firstVerdictSeconds','endToEndSeconds']
    delta={k:round(new[k]-old[k],3) if new[k] is not None and old[k] is not None else None for k in times}
    out[arm]=dict(before=old,after=new,deltaSeconds=delta)
(root/'comparison.public.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
