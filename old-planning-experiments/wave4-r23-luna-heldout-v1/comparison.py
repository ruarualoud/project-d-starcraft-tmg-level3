import gzip,json,pathlib
from datetime import datetime
root=pathlib.Path(__file__).resolve().parent
def read(path):
    return json.loads(path.read_text())
summary=[]
for tag in ('Gate','Far'):
    base=root/f'{tag}-luna'
    r=read(base/'live/result.public.json')
    assert len(r['attempts'])==1
    a=r['attempts'][0]
    p=json.load(gzip.open(base/'live/prompt.private.gz'))
    nodes={n['nodeId']:n['content'] for n in p['nodes']}
    rows=nodes['deployment-choice-review']['placements']
    facts={f['factId']:f for f in nodes['decision-change-review']['facts']}
    args=r.get('args') or {}
    decision=args.get('deploymentDecision',{})
    picked=next((row for row in rows if row['placement']==decision.get('choice')),None)
    impacts=[]
    for fact_id,effect in (decision.get('reflection',{}).get('material') or {}).items():
        f=facts[fact_id]
        impacts.append(dict(subject=f['subject'],name=(f.get('after') or {}).get('name'),**effect))
    usage=r.get('providerEvidence') or {}
    it,ot=a.get('reported_input_units'),a.get('reported_output_units')
    cached=usage.get('inputCacheHitUnits')
    usd=None
    if a['usage_known'] and isinstance(cached,int):usd=round(((it-cached)*.20+cached*.02+ot*1.20)/1e6,6)
    boundary=r.get('boundary') or {}
    summary.append(dict(arm=tag,board=r['board'],candidate=decision.get('choice'),selected=picked['unit'] if picked else None,placements=rows,priority=decision.get('priority'),counterweight=decision.get('counterweight'),impacts=impacts,decisionEffect=decision.get('reflection',{}).get('decisionEffect'),goal=(args.get('plan') or {}).get('currentGoal'),revisionReason=(args.get('plan') or {}).get('revisionReason'),formationPurpose=args.get('formationTacticalPurpose'),serverModel=r.get('serverModel'),reasoningEffort=r.get('effort'),signed=boundary.get('accepted'),issue=boundary.get('issue'),failure=r['stop'] if not args else None,providerSeconds=round((datetime.fromisoformat(a['settled_at'])-datetime.fromisoformat(a['dispatched_at'])).total_seconds(),3),firstVerdictSeconds=boundary.get('elapsedMs')/1000 if boundary.get('elapsedMs') is not None else None,endToEndFirstPlanSeconds=round(r['decideMs']/1000,3),tokens={'input':it,'output':ot,'cached':cached,'reasoning':usage.get('reasoningOutputUnits'),'known':bool(a['usage_known'])},estimatedUSD=usd,outputHash=r.get('outputHash'),liveRoom=r['room']))
(root/'comparison.public.json').write_text(json.dumps(summary,indent=2,ensure_ascii=False)+'\n')
for v in summary:print(v['arm'],v['selected'],v['priority'],v['counterweight'],v['signed'],v['endToEndFirstPlanSeconds'])
