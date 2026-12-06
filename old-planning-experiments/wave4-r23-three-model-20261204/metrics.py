import json
from datetime import datetime
from pathlib import Path

root=Path(__file__).resolve().parent
rates={'mini':(.75,.075,4.50),'luna':(.20,.02,1.20),'sol':(2,.10,10)}
items=[]
for model,(input_rate,cache_rate,output_rate) in rates.items():
    for arm in ('Gate','Far'):
        cell=root/f'{arm}-{model}'
        r=json.loads((cell/'live/result.public.json').read_text())
        assert len(r['attempts'])==1
        assert (cell/'dispatch.once').exists()
        a=r['attempts'][0]
        info=r.get('providerEvidence') or {}
        args=r.get('args') or {}
        placement=args.get('deploymentDecision',{}).get('choice')
        rows=json.loads((cell/'preflight/checked.json').read_text())['placements']
        row=next((v for v in rows if v['placement']==placement),{})
        n_in,n_out=a.get('reported_input_units'),a.get('reported_output_units')
        if not a['usage_known']:
            n_in,n_out=None,None
        cached=info.get('inputCacheHitUnits')
        usd=0 if a['usage_known'] and n_in==0 and n_out==0 else None
        if isinstance(cached,int) and isinstance(n_in,int) and isinstance(n_out,int):
            usd=round(((n_in-cached)*input_rate+cached*cache_rate+n_out*output_rate)/1e6,6)
        def dt(value):
            return datetime.fromisoformat(value.replace('Z','+00:00'))
        ts=[a.get('dispatched_at'),a.get('settled_at')]
        boundary=r.get('boundary') or {}
        d=args.get('deploymentDecision',{})
        items.append(dict(model=model,arm=arm,status=a['status'],unit=row.get('unit'),serverModel=r.get('serverModel'),
            usageKnown=bool(a['usage_known']),failure=r['stop'] if not args else None,signed=boundary.get('accepted'),issue=boundary.get('issue'),priority=d.get('priority'),counterweight=d.get('counterweight'),
            providerSeconds=round((dt(ts[1])-dt(ts[0])).total_seconds(),3) if all(ts) else None,
            firstVerdictSeconds=round(boundary['elapsedMs']/1000,3) if 'elapsedMs' in boundary else None,
            decisionSeconds=round(r['decideMs']/1000,3),inputTokens=n_in,outputTokens=n_out,cachedTokens=cached,
            reasoningTokens=info.get('reasoningOutputUnits'),estimatedStandardUSD=usd,
            originalGoal=args.get('plan',{}).get('currentGoal'),formation=args.get('formationPurpose'),
            outputHash=r.get('outputHash'),actionMenu=r.get('actionMenu')))
(root/'metrics.public.json').write_text(json.dumps(dict(items=items,pricing='Standard US dollars per million tokens, estimated from provider usage, not invoiced amounts.',ratesUncachedCachedOutput=rates),ensure_ascii=False,indent=2)+'\n')
for i in items:
    print(*(i[k] for k in ('arm','model','unit','signed','providerSeconds','firstVerdictSeconds','decisionSeconds','estimatedStandardUSD','serverModel')))
