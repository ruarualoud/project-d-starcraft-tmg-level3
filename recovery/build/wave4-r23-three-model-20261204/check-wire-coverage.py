from pathlib import Path
import json, gzip, copy
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parent
rows=[]
for cell in ('Gate-mini','Far-luna'):
    before=json.load(gzip.open(root/cell/'live/prompt.private.gz'))
    verified=list((root/cell).glob('shape-check-*/checked.json'))
    assert verified,cell
    after=json.load(gzip.open(verified[-1].parent/'shape-prompt.gz'))
    args=json.loads((root/cell/'live/result.public.json').read_text())['args']
    schema=lambda a:a['agentLoop']['tools'][0]['function']['parameters']
    Draft202012Validator(schema(before)).validate(args)
    validator=Draft202012Validator(schema(after))
    review=next(n['content'] for n in after['nodes'] if n['nodeId']=='decision-change-review')
    facts=[f for f in review['facts'] if f['material']]
    data=copy.deepcopy(args)
    d=data['deploymentDecision'];original=d['reflection']
    judged={}
    for f in facts:
        relation=next((r for r in original['impacts'] if f['factId'] in r['factIds']),None)
        if relation:judged[f['factId']]={k:relation[k] for k in ('assumptionRef','impact')}
    d['reflection']={'decisionEffect':original['decisionEffect'],'material':judged,'additionalImpacts':[]}
    expected=cell=='Far-luna'
    assert validator.is_valid(data)==expected
    for f in facts:
        judged.setdefault(f['factId'],dict(assumptionRef='plan-assumption-0',impact='no_material_effect'))
    branches=schema(after)['properties']['deploymentDecision']['anyOf']
    for b in branches[:2]:
        d['choice']=b['properties']['choice']['enum'][0];d['priority']=b['properties']['priority']['enum'][0];d['counterweight']=b['properties']['counterweight']['enum'][0]
        assert validator.is_valid(data),list(validator.iter_errors(data))[:1]
    judged.pop(facts[0]['factId'])
    assert not validator.is_valid(data)
    rows.append(dict(cell=cell,actualOldReplyValidAgainstOldWire=True,sameCoverageValidAgainstNewWire=expected,completeSyntheticReasoningPermitsEither=True,missingMaterialRejectedByPlanningToolSchema=True,material=[f['after']['name'] for f in facts]))
(root/'wire-coverage.public.json').write_text(json.dumps(dict(cases=rows,providerCalls=0),indent=2)+'\n')
print('Both actual native tool schemas verified')
